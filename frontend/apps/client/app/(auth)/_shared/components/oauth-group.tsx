"use client"

import { Github, Google } from "@thesvg/react"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import React from "react"
import { API_ORIGIN } from "@/lib/api-config"
import { rememberNextPath } from "@/lib/next-path"

export default function OauthGroup() {
  function startOAuth(provider: "google" | "github") {
    rememberNextPath()
    window.location.assign(`${API_ORIGIN}/oauth2/authorization/${provider}`)
  }

  return (
    <FieldGroup className="grid grid-cols-2">
      <Button
        type="button"
        variant="secondary"
        onClick={() => startOAuth("github")}
      >
        <Github className="size-4" variant="mono" />
        Github
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={() => startOAuth("google")}
      >
        <Google className="size-4" variant="mono" />
        Google
      </Button>
    </FieldGroup>
  )
}
