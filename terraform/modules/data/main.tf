# one table holds everything: characters, shares, and export jobs
#
#   item         PK                SK                          GSI1PK           GSI1SK
#   character    USER#<sub>        CHAR#<charId>               -                -
#   share        USER#<ownerSub>   SHARE#<charId>#<email>      EMAIL#<email>    OWNER#<ownerSub>#CHAR#<charId>
#   export job   JOB#<jobId>       META                        -                -
#
# characters and jobs have no GSI1 attributes, so they never show up in the
# index. only share items do, which is what "shared with me" queries use.
resource "aws_dynamodb_table" "this" {
  name         = "${var.name_prefix}-data"
  billing_mode = "PAY_PER_REQUEST" # no capacity to manage, costs ~nothing when idle

  hash_key  = "PK"
  range_key = "SK"

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  attribute {
    name = "GSI1PK"
    type = "S"
  }

  attribute {
    name = "GSI1SK"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI1"
    hash_key        = "GSI1PK"
    range_key       = "GSI1SK"
    projection_type = "ALL"
  }
}