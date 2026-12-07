"""Character Vault API: one lambda behind an API Gateway HTTP API (payload v2).

API Gateway has already checked the cognito id token by the time we run, so
the verified claims (sub, email) are read from the request context.

DynamoDB layout (see terraform/modules/data/main.tf):
  character   PK=USER#<sub>       SK=CHAR#<id>
  share       PK=USER#<ownerSub>  SK=SHARE#<charId>#<email>
              GSI1PK=EMAIL#<email>  GSI1SK=OWNER#<ownerSub>#CHAR#<charId>


              THIS PART IS AI GENERATED 
"""

import base64
import json
import logging
import os
import re
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal
from urllib.parse import unquote

import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger()
logger.setLevel(logging.INFO)

STAT_NAMES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"]

CHARACTER_FIELDS = [
    "name", "system", "race", "characterClass", "subclass", "background",
    "alignment", "level", "hp", "maxHp", "temporaryHp", "armorClass",
    "speed", "stats", "inventory", "abilities", "notes",
]

EMAIL_RE = re.compile(r"^[^@\s#]+@[^@\s#]+\.[^@\s#]+$")


# ------------------------------------------------------------------- plumbing

_table = None


def get_table():
    global _table
    if _table is None:
        _table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
    return _table


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


def _json_default(value):
    # dynamodb hands numbers back as Decimal, which json can't write
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    raise TypeError(f"Cannot serialize {type(value)}")


def respond(status, body=None):
    # CORS headers are added by API Gateway, not here
    if body is None:
        return {"statusCode": status}
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body, default=_json_default),
    }


@dataclass
class Identity:
    sub: str
    email: str
    email_verified: bool


def get_identity(event):
    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )
    sub = claims.get("sub")
    if not sub:
        raise ApiError(401, "Unauthorized")
    return Identity(
        sub=sub,
        email=str(claims.get("email", "")).strip().lower(),
        email_verified=str(claims.get("email_verified", "")).lower() == "true",
    )


def parse_body(event):
    raw = event.get("body")
    if not raw:
        raise ApiError(400, "Request body is required.")
    try:
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8")
        data = json.loads(raw)
    except ValueError:
        raise ApiError(400, "Request body must be valid JSON.")
    if not isinstance(data, dict):
        raise ApiError(400, "Request body must be a JSON object.")
    return data


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def query_all(**kwargs):
    """Run a query and follow pagination until every item is read."""
    items = []
    while True:
        result = get_table().query(**kwargs)
        items.extend(result.get("Items", []))
        last_key = result.get("LastEvaluatedKey")
        if not last_key:
            return items
        kwargs["ExclusiveStartKey"] = last_key


def is_conditional_failure(err):
    return err.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException"


# ----------------------------------------------------------------------- keys

def user_pk(sub):
    return f"USER#{sub}"


def char_sk(char_id):
    return f"CHAR#{char_id}"


def share_sk(char_id, email):
    return f"SHARE#{char_id}#{email}"

def export_sk(job_id):
    return f"EXPORT#{job_id}"

# ----------------------------------------------------------------- validation

def _string(data, field, max_len, required=False, strip=True):
    value = data.get(field, "")
    if not isinstance(value, str):
        raise ApiError(400, f"{field} must be a string.")
    if strip:
        value = value.strip()
    if required and not value.strip():
        raise ApiError(400, f"{field} is required.")
    if len(value) > max_len:
        raise ApiError(400, f"{field} must be at most {max_len} characters.")
    return value


def _integer(data, field, low, high, default):
    value = data.get(field, default)
    if isinstance(value, bool) or not isinstance(value, int):
        raise ApiError(400, f"{field} must be a whole number.")
    if not low <= value <= high:
        raise ApiError(400, f"{field} must be between {low} and {high}.")
    return value


def _string_list(data, field, max_items=200, max_len=500):
    value = data.get(field, [])
    if not isinstance(value, list):
        raise ApiError(400, f"{field} must be a list.")
    if len(value) > max_items:
        raise ApiError(400, f"{field} can have at most {max_items} entries.")
    cleaned = []
    for entry in value:
        if not isinstance(entry, str):
            raise ApiError(400, f"{field} entries must be strings.")
        if len(entry) > max_len:
            raise ApiError(400, f"{field} entries must be at most {max_len} characters.")
        cleaned.append(entry)
    return cleaned


def validate_character(data):
    """Check a CharacterInput body and return only the fields we store."""
    raw_stats = data.get("stats", {})
    if not isinstance(raw_stats, dict):
        raise ApiError(400, "stats must be an object.")

    return {
        "name": _string(data, "name", 100, required=True),
        "system": _string(data, "system", 100),
        "race": _string(data, "race", 100),
        "characterClass": _string(data, "characterClass", 100),
        "subclass": _string(data, "subclass", 100),
        "background": _string(data, "background", 100),
        "alignment": _string(data, "alignment", 100),
        "level": _integer(data, "level", 1, 20, 1),
        "hp": _integer(data, "hp", 0, 9999, 1),
        "maxHp": _integer(data, "maxHp", 0, 9999, 1),
        "temporaryHp": _integer(data, "temporaryHp", 0, 9999, 0),
        "armorClass": _integer(data, "armorClass", 0, 99, 10),
        "speed": _integer(data, "speed", 0, 999, 30),
        "stats": {name: _integer(raw_stats, name, 1, 30, 10) for name in STAT_NAMES},
        "inventory": _string_list(data, "inventory"),
        "abilities": _string_list(data, "abilities"),
        "notes": _string(data, "notes", 10000, strip=False),
    }


def to_character(item):
    """Item from dynamodb -> the Character shape the frontend expects."""
    character = {field: item.get(field) for field in CHARACTER_FIELDS}
    character["id"] = item["id"]
    character["updatedAt"] = item["updatedAt"]
    return character


# ------------------------------------------------------------------ characters

def _get_owned_item(sub, char_id):
    item = get_table().get_item(
        Key={"PK": user_pk(sub), "SK": char_sk(char_id)}
    ).get("Item")
    if not item:
        raise ApiError(404, "Character not found.")
    return item


def health(event, identity):
    return respond(200, {"status": "ok"})


def list_characters(event, identity):
    items = query_all(
        KeyConditionExpression="PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues={":pk": user_pk(identity.sub), ":sk": "CHAR#"},
    )
    characters = [to_character(item) for item in items]
    characters.sort(key=lambda c: c["updatedAt"], reverse=True)
    return respond(200, characters)


def create_character(event, identity):
    data = validate_character(parse_body(event))
    char_id = str(uuid.uuid4())
    item = {
        "PK": user_pk(identity.sub),
        "SK": char_sk(char_id),
        "id": char_id,
        "updatedAt": utc_now(),
        **data,
    }
    get_table().put_item(Item=item)
    return respond(201, to_character(item))


def get_character(event, identity, char_id):
    return respond(200, to_character(_get_owned_item(identity.sub, char_id)))


def update_character(event, identity, char_id):
    data = validate_character(parse_body(event))
    item = {
        "PK": user_pk(identity.sub),
        "SK": char_sk(char_id),
        "id": char_id,
        "updatedAt": utc_now(),
        **data,
    }
    try:
        old = get_table().put_item(
            Item=item,
            ConditionExpression="attribute_exists(PK)",
            ReturnValues="ALL_OLD",
        ).get("Attributes", {})
    except ClientError as err:
        if is_conditional_failure(err):
            raise ApiError(404, "Character not found.")
        raise

    # share items keep a copy of the name for the "shared with me" list
    if old.get("name") != data["name"]:
        for share in _share_items(identity.sub, char_id):
            get_table().update_item(
                Key={"PK": share["PK"], "SK": share["SK"]},
                UpdateExpression="SET #n = :n",
                ExpressionAttributeNames={"#n": "name"},
                ExpressionAttributeValues={":n": data["name"]},
            )
    return respond(200, to_character(item))


def delete_character(event, identity, char_id):
    old = get_table().delete_item(
        Key={"PK": user_pk(identity.sub), "SK": char_sk(char_id)},
        ReturnValues="ALL_OLD",
    ).get("Attributes")
    if not old:
        raise ApiError(404, "Character not found.")
    for share in _share_items(identity.sub, char_id):
        get_table().delete_item(Key={"PK": share["PK"], "SK": share["SK"]})
    return respond(204)


# ---------------------------------------------------------------------- shares

def _share_items(owner_sub, char_id):
    return query_all(
        KeyConditionExpression="PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues={
            ":pk": user_pk(owner_sub),
            ":sk": f"SHARE#{char_id}#",
        },
    )


def list_shares(event, identity, char_id):
    _get_owned_item(identity.sub, char_id)
    emails = sorted(item["email"] for item in _share_items(identity.sub, char_id))
    return respond(200, [{"email": email} for email in emails])


def create_share(event, identity, char_id):
    character = _get_owned_item(identity.sub, char_id)

    email = _string(parse_body(event), "email", 254, required=True).lower()
    if not EMAIL_RE.match(email):
        raise ApiError(400, "Enter a valid email address.")
    if email == identity.email:
        raise ApiError(400, "You already own this character.")

    get_table().put_item(Item={
        "PK": user_pk(identity.sub),
        "SK": share_sk(char_id, email),
        "GSI1PK": f"EMAIL#{email}",
        "GSI1SK": f"OWNER#{identity.sub}#CHAR#{char_id}",
        "ownerId": identity.sub,
        "characterId": char_id,
        "email": email,
        "name": character["name"],
    })
    return respond(201, {"email": email})


def delete_share(event, identity, char_id, email):
    _get_owned_item(identity.sub, char_id)
    get_table().delete_item(
        Key={"PK": user_pk(identity.sub), "SK": share_sk(char_id, email.strip().lower())}
    )
    return respond(204)


def _require_verified_email(identity):
    if not identity.email or not identity.email_verified:
        raise ApiError(403, "A verified email address is required.")


def list_shared(event, identity):
    _require_verified_email(identity)
    items = query_all(
        IndexName="GSI1",
        KeyConditionExpression="GSI1PK = :e",
        ExpressionAttributeValues={":e": f"EMAIL#{identity.email}"},
    )
    shared = [
        {"ownerId": i["ownerId"], "characterId": i["characterId"], "name": i["name"]}
        for i in items
    ]
    shared.sort(key=lambda s: s["name"].lower())
    return respond(200, shared)


def get_shared(event, identity, owner_id, char_id):
    _require_verified_email(identity)
    share = get_table().get_item(
        Key={"PK": user_pk(owner_id), "SK": share_sk(char_id, identity.email)}
    ).get("Item")
    if not share:
        # 404 rather than 403, so ids can't be probed for existence
        raise ApiError(404, "Character not found.")
    return respond(200, to_character(_get_owned_item(owner_id, char_id)))


# --------------------------------------------------------------------- exports

def create_export(event, identity, char_id):
    # Verify that the requesting user owns the character
    _get_owned_item(identity.sub, char_id)

    job_id = str(uuid.uuid4())

    item = {
        "PK": user_pk(identity.sub),
        "SK": export_sk(job_id),
        "jobId": job_id,
        "ownerId": identity.sub,
        "characterId": char_id,
        "status": "QUEUED",
        "createdAt": utc_now(),
    }

    get_table().put_item(Item=item)

    message = {
        "jobId": job_id,
        "ownerId": identity.sub,
        "characterId": char_id,
    }

    try:
        sqs = boto3.client("sqs")

        sqs.send_message(
            QueueUrl=os.environ["EXPORT_QUEUE_URL"],
            MessageBody=json.dumps(message),
        )

    except Exception:
        logger.exception("Failed to queue export job %s", job_id)

        get_table().update_item(
            Key={
                "PK": user_pk(identity.sub),
                "SK": export_sk(job_id),
            },
            UpdateExpression="SET #status = :failed",
            ConditionExpression="#status = :queued",
            ExpressionAttributeNames={
                "#status": "status",
            },
            ExpressionAttributeValues={
                ":failed": "FAILED",
                ":queued": "QUEUED",
            },
        )

        raise ApiError(500, "Failed to queue PDF export.")

    return respond(202, {"jobId": job_id})


def get_export_status(event, identity, job_id):
    job = get_table().get_item(
        Key={
            "PK": user_pk(identity.sub),
            "SK": export_sk(job_id),
        },
        ConsistentRead=True,
    ).get("Item")

    if not job:
        raise ApiError(404, "Export job not found.")

    result = {
        "jobId": job_id,
        "status": job["status"],
    }

    if job["status"] == "DONE":
        s3 = boto3.client("s3")

        result["downloadUrl"] = s3.generate_presigned_url(
            "get_object",
            Params={
                "Bucket": os.environ["EXPORTS_BUCKET"],
                "Key": job["s3Key"],
            },
            ExpiresIn=300,
        )

    return respond(200, result)

# ---------------------------------------------------------------------- router

def _route(method, template, fn, public=False):
    pattern = re.compile(re.sub(r"\{\w+\}", "([^/]+)", template))
    return method, pattern, fn, public


ROUTES = [
    _route("GET", "/health", health, public=True),

    _route("GET", "/characters", list_characters),
    _route("POST", "/characters", create_character),
    _route("GET", "/characters/{id}", get_character),
    _route("PUT", "/characters/{id}", update_character),
    _route("DELETE", "/characters/{id}", delete_character),

    _route("GET", "/characters/{id}/shares", list_shares),
    _route("POST", "/characters/{id}/shares", create_share),
    _route("DELETE", "/characters/{id}/shares/{email}", delete_share),

    _route("GET", "/shared", list_shared),
    _route("GET", "/shared/{ownerId}/{id}", get_shared),

    _route("POST", "/characters/{id}/exports", create_export),
    _route("GET", "/exports/{jobId}", get_export_status),
]


def handler(event, context):
    try:
        http = event["requestContext"]["http"]
        method = http["method"].upper()

        # preflight is normally answered by the OPTIONS route + API Gateway cors
        if method == "OPTIONS":
            return respond(204)

        path = (event.get("rawPath") or http.get("path") or "/").rstrip("/") or "/"

        path_matched = False
        for route_method, pattern, fn, public in ROUTES:
            match = pattern.fullmatch(path)
            if not match:
                continue
            path_matched = True
            if route_method != method:
                continue
            params = [unquote(group) for group in match.groups()]
            identity = None if public else get_identity(event)
            return fn(event, identity, *params)

        if path_matched:
            raise ApiError(405, "Method not allowed.")
        raise ApiError(404, "Not found.")

    except ApiError as err:
        return respond(err.status, {"message": err.message})
    except Exception:
        logger.exception("Unhandled error")
        return respond(500, {"message": "Internal server error."})