import json
import logging
import os

import boto3
from botocore.exceptions import ClientError

from pdf_generator import generate_pdf


logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

TABLE_NAME = os.environ.get("TABLE_NAME")
EXPORTS_BUCKET = os.environ.get("EXPORTS_BUCKET")

dynamodb = boto3.resource("dynamodb")
s3 = boto3.client("s3")

def get_export_job(table, owner_id, job_id):
    response = table.get_item(
        Key={
            "PK": f"USER#{owner_id}",
            "SK": f"EXPORT#{job_id}",
        },
        ConsistentRead=True,
    )

    return response.get("Item")

def get_character(table, owner_id, character_id):
    response = table.get_item(
        Key={
            "PK": f"USER#{owner_id}",
            "SK": f"CHAR#{character_id}",
        },
        ConsistentRead=True,
    )

    return response.get("Item")

def upload_pdf(pdf_bytes, owner_id, job_id):
    s3_key = f"exports/{owner_id}/{job_id}.pdf"

    s3.put_object(
        Bucket=EXPORTS_BUCKET,
        Key=s3_key,
        Body=pdf_bytes,
        ContentType="application/pdf",
        ContentDisposition='attachment; filename="character-sheet.pdf"',
    )

    logger.info("Uploaded PDF to %s", s3_key)

    return s3_key

def update_export_status(
    table,
    owner_id,
    job_id,
    status,
    s3_key=None,
):
    update_expression = "SET #status = :status"

    expression_names = {
        "#status": "status",
    }

    expression_values = {
        ":status": status,
        ":queued": "QUEUED",
    }

    if s3_key is not None:
        update_expression += ", s3Key = :s3Key"
        expression_values[":s3Key"] = s3_key

    try:
        table.update_item(
            Key={
                "PK": f"USER#{owner_id}",
                "SK": f"EXPORT#{job_id}",
            },
            UpdateExpression=update_expression,
            ExpressionAttributeNames=expression_names,
            ExpressionAttributeValues=expression_values,
            ConditionExpression=(
                "attribute_exists(PK) AND #status = :queued"
            ),
        )

    except ClientError as error:
        if (
            error.response["Error"]["Code"]
            == "ConditionalCheckFailedException"
        ):
            logger.info(
                "Export job %s no longer exists or is not queued",
                job_id,
            )
            return

        raise

def process_export(table, message):
    job_id = message["jobId"]
    owner_id = message["ownerId"]
    character_id = message["characterId"]

    logger.info("Processing export job %s", job_id)

    # Retrieve the export job.
    job = get_export_job(table, owner_id, job_id)

    if job is None:
        logger.warning("Export job %s does not exist", job_id)
        return

    # Avoid reprocessing completed or failed jobs.
    if job.get("status") in ("DONE", "FAILED"):
        logger.info("Export job %s already finished", job_id)
        return

    if job.get("status") != "QUEUED":
        raise ValueError("Unexpected export job status")

    # Ensure the message matches the stored export job.
    if job.get("characterId") != character_id:
        raise ValueError("Character ID does not match export job")

    # Retrieve the character.
    character = get_character(
        table,
        owner_id,
        character_id,
    )

    if character is None:
        logger.warning(
            "Character not found for export job %s",
            job_id,
        )

        update_export_status(
            table,
            owner_id,
            job_id,
            "FAILED",
        )

        return

    # Generate the PDF.
    pdf_bytes = generate_pdf(character)

    # Upload the PDF to S3.
    s3_key = upload_pdf(
        pdf_bytes,
        owner_id,
        job_id,
    )

    # Mark the export as completed.
    update_export_status(
        table,
        owner_id,
        job_id,
        "DONE",
        s3_key,
    )

    logger.info("Completed export job %s", job_id)

def handler(event, context):
    if not TABLE_NAME or not EXPORTS_BUCKET:
        raise RuntimeError(
            "TABLE_NAME and EXPORTS_BUCKET must be configured"
        )

    table = dynamodb.Table(TABLE_NAME)

    records = event["Records"]

    for record in records:
        try:
            message = json.loads(record["body"])

            if not isinstance(message, dict):
                raise ValueError("Invalid export message")

            required_fields = [
                "jobId",
                "ownerId",
                "characterId",
            ]

            for field in required_fields:
                if (
                    not isinstance(message.get(field), str)
                    or not message[field].strip()
                ):
                    raise ValueError(
                        f"Missing or invalid field: {field}"
                    )

            process_export(table, message)

        except Exception:
            logger.exception(
                "Failed to process SQS message %s",
                record.get("messageId", "unknown"),
            )

            raise

    return {
        "processed": len(records),
    }