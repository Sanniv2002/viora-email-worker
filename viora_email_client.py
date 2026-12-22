"""Minimal async FastAPI-side client for the Viora email Worker."""
from __future__ import annotations

import os
from typing import Any

import httpx


class VioraEmailError(RuntimeError):
    def __init__(self, status_code: int, payload: dict[str, Any]):
        self.status_code = status_code
        self.payload = payload
        super().__init__(f"Viora email service returned HTTP {status_code}: {payload}")


class VioraEmailClient:
    def __init__(self, base_url: str | None = None, api_key: str | None = None):
        self.base_url = (base_url or os.environ["EMAIL_SERVICE_URL"]).rstrip("/")
        self.api_key = api_key or os.environ["EMAIL_SERVICE_API_KEY"]

    async def send(self, endpoint: str, payload: dict[str, Any]) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=httpx.Timeout(10.0, connect=3.0)) as client:
            response = await client.post(
                f"{self.base_url}/v1/email/{endpoint}",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json=payload,
            )
        try:
            data = response.json()
        except ValueError:
            data = {"error": "non_json_response"}
        if response.status_code != 200:
            raise VioraEmailError(response.status_code, data)
        return data

    async def verification(self, *, to: str, verification_url: str, name: str | None = None):
        return await self.send("verification", _compact({"to": to, "name": name, "verificationUrl": verification_url}))

    async def welcome(self, *, to: str, name: str | None = None, login_url: str | None = None):
        return await self.send("welcome", _compact({"to": to, "name": name, "loginUrl": login_url}))

    async def password_reset(self, *, to: str, reset_url: str, name: str | None = None):
        return await self.send("password-reset", _compact({"to": to, "name": name, "resetUrl": reset_url}))

    async def sign_in_alert(self, *, to: str, name: str | None = None, details: str | None = None, login_url: str | None = None):
        return await self.send("sign-in-alert", _compact({"to": to, "name": name, "details": details, "loginUrl": login_url}))

    async def password_changed(self, *, to: str, name: str | None = None):
        return await self.send("password-changed", _compact({"to": to, "name": name}))

    async def email_changed(self, *, notify_to: str, old_email: str, new_email: str, name: str | None = None):
        return await self.send("email-changed", _compact({"to": notify_to, "name": name, "oldEmail": old_email, "newEmail": new_email}))

    async def maintenance(self, *, to: str, message: str, name: str | None = None, title: str | None = None, scheduled_at: str | None = None):
        return await self.send("maintenance", _compact({"to": to, "name": name, "title": title, "message": message, "scheduledAt": scheduled_at}))

    async def service_restored(self, *, to: str, name: str | None = None, title: str | None = None, message: str | None = None):
        return await self.send("service-restored", _compact({"to": to, "name": name, "title": title, "message": message}))

    async def deployment_success(self, *, to: str, project_name: str, environment: str, name: str | None = None, version: str | None = None, deployment_url: str | None = None):
        return await self.send("deployment-success", _compact({"to": to, "name": name, "projectName": project_name, "environment": environment, "version": version, "deploymentUrl": deployment_url}))

    async def deployment_failure(self, *, to: str, project_name: str, environment: str, error_message: str, name: str | None = None, version: str | None = None, deployment_url: str | None = None):
        return await self.send("deployment-failure", _compact({"to": to, "name": name, "projectName": project_name, "environment": environment, "version": version, "errorMessage": error_message, "deploymentUrl": deployment_url}))

    async def billing_threshold(self, *, to: str, threshold_percent: float, current_spend: str, budget_limit: str, name: str | None = None, billing_period: str | None = None, billing_url: str | None = None):
        return await self.send("billing-threshold", _compact({"to": to, "name": name, "thresholdPercent": threshold_percent, "currentSpend": current_spend, "budgetLimit": budget_limit, "billingPeriod": billing_period, "billingUrl": billing_url}))


def _compact(data: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in data.items() if value is not None}


# Example FastAPI wiring:
#
# from fastapi import APIRouter, HTTPException
# from viora_email_client import VioraEmailClient, VioraEmailError
#
# router = APIRouter()
# email_client = VioraEmailClient()
#
# @router.post("/internal/test-email")
# async def test_email(to: str):
#     try:
#         return await email_client.verification(
#             to=to,
#             name="Test User",
#             verification_url="https://cviora.online/verify?token=TEST_ONLY",
#         )
#     except VioraEmailError as exc:
#         raise HTTPException(status_code=502, detail=exc.payload) from exc
