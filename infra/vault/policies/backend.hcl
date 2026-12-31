# Least privilege: the backend may only read its own secret path (KV v2).
path "secret/data/skillswap/backend" {
  capabilities = ["read"]
}

path "secret/metadata/skillswap/backend" {
  capabilities = ["read"]
}
