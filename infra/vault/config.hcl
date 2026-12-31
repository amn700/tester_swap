# Vault server configuration — localhost / school setup.
# Production mode (init + unseal), but deliberately simple: single node,
# file storage, API reachable only inside the Docker network
# and through nginx (https://localhost:8445).

ui = true

# Docker containers have no memory locking by default; disable_mlock avoids
# needing the IPC_LOCK capability. Fine for a local project.
disable_mlock = true

storage "file" {
  path = "/vault/data"
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  # Plain HTTP only inside the private Docker network (port is never
  # published). Real deployments: tls_disable = 0 + certs.
  tls_disable = 1
}

api_addr = "http://vault:8200"
