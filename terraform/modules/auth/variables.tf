variable "name_prefix" {
  type = string
}

# where cognito may send the user back after sign in
variable "callback_urls" {
  type = list(string)
}

# where cognito may send the user back after sign out
variable "logout_urls" {
  type = list(string)
}