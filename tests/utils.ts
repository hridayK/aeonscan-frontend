import type { Page } from "@playwright/test"

export interface Credentials {
  username: string
  password: string
}

// Demo credentials come from the environment (EVAL_*) so tests never embed
// hosted secrets. The fallbacks are the local-development demo accounts.
export const admin: Credentials = {
  username: process.env.EVAL_ADMIN_USERNAME ?? "demo_admin",
  password: process.env.EVAL_ADMIN_PASSWORD ?? "test-admin-pass-123",
}

export const auditor: Credentials = {
  username: process.env.EVAL_AUDITOR_USERNAME ?? "demo_auditor",
  password: process.env.EVAL_AUDITOR_PASSWORD ?? "test-auditor-pass-123",
}

export const technician: Credentials = {
  username: process.env.EVAL_TECHNICIAN_USERNAME ?? "demo_technician",
  password: process.env.EVAL_TECHNICIAN_PASSWORD ?? "test-tech-pass-123",
}

export async function login(page: Page, creds: Credentials): Promise<void> {
  await page.goto("/login")
  await page.locator('input[autocomplete="username"]').fill(creds.username)
  await page.locator('input[autocomplete="current-password"]').fill(creds.password)
  await page.getByRole("button", { name: "Log in" }).click()
  await page.getByRole("heading", { name: "Warehouse Map" }).waitFor()
}
