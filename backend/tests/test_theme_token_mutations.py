"""Tests for Global Design Token Editing via the FastAPI BFF and Odoo Composition RPC.

Verifies:
1. Retrieval of theme_data in composition responses.
2. Mutation of theme properties (palette, colors, fonts, scales) with instance_id='theme'.
3. Precise error mapping and propagation for invalid tokens (hex colors, fonts, palettes, scales).
4. Undo and redo routing through canonical history.
"""
import os
import sys
from unittest.mock import MagicMock, patch

os.environ.setdefault("DEBUG", "true")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from adapters.session_adapter import SessionAdapter
from main import app
from security.auth import get_current_user


@pytest.fixture
def auth_client():
    """TestClient with authenticated user dependency override."""
    app.dependency_overrides[get_current_user] = lambda: {
        "uid": 1,
        "sub": "developer_test",
        "role": "developer"
    }
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()


# ============================================================================
# 1. Composition Retrieval with Theme Data
# ============================================================================

def test_get_composition_includes_canonical_theme_data(auth_client):
    """GET /api/v1/sessions/{id}/composition includes structured theme_data."""
    mock_composition = {
        "status": "success",
        "version_id": 42,
        "version_uuid": "v-uuid-42",
        "layout_data": {"desktop": {"root": []}},
        "component_tree_data": {"id": "root", "type": "page", "children": []},
        "theme_data": {
            "palette_family": "modern_tech",
            "colors": {
                "primary": "#3B82F6",
                "primary_foreground": "#FFFFFF",
                "secondary": "#64748B",
                "accent": "#06B6D4",
                "background": "#FFFFFF",
                "surface": "#F8FAFC",
                "foreground": "#0F172A",
                "border": "#E2E8F0"
            },
            "font_pair": "modern_tech",
            "font_heading": "Inter",
            "font_body": "Inter",
            "density": "standard",
            "corner_style": "soft",
            "depth_level": "subtle"
        }
    }

    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.get_composition", return_value=mock_composition):
        res = auth_client.get("/api/v1/sessions/10/composition")
        assert res.status_code == 200
        data = res.json()
        assert "theme_data" in data
        assert data["theme_data"]["palette_family"] == "modern_tech"
        assert data["theme_data"]["colors"]["primary"] == "#3B82F6"
        assert data["theme_data"]["font_heading"] == "Inter"
        assert data["theme_data"]["density"] == "standard"


# ============================================================================
# 2. Mutating Theme Tokens via instance_id='theme'
# ============================================================================

def test_mutate_theme_palette_family(auth_client):
    """Mutating palette_family successfully routes to BFF and returns success."""
    expected_resp = {
        "status": "success",
        "version_id": 43,
        "version_uuid": "v-uuid-43",
        "property": "palette_family",
        "value": "luxury"
    }

    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.mutate_composition", return_value=expected_resp) as mock_mutate:
        res = auth_client.post(
            "/api/v1/sessions/10/composition/mutate",
            json={"instance_id": "theme", "property": "palette_family", "value": "luxury"}
        )
        assert res.status_code == 200
        assert res.json() == expected_resp
        mock_mutate.assert_called_once_with(10, "theme", "palette_family", "luxury")


def test_mutate_theme_primary_color(auth_client):
    """Mutating color_primary updates the brand token."""
    expected_resp = {
        "status": "success",
        "version_id": 44,
        "property": "color_primary",
        "value": "#2563EB"
    }

    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.mutate_composition", return_value=expected_resp) as mock_mutate:
        res = auth_client.post(
            "/api/v1/sessions/10/composition/mutate",
            json={"instance_id": "theme", "property": "color_primary", "value": "#2563EB"}
        )
        assert res.status_code == 200
        mock_mutate.assert_called_once_with(10, "theme", "color_primary", "#2563EB")


def test_mutate_theme_design_scales(auth_client):
    """Mutating density, corner_style, and depth_level."""
    for prop, val in [("density", "compact"), ("corner_style", "rounded"), ("depth_level", "elevated")]:
        with patch("api.routes._require_session_access", return_value=True), \
             patch("api.routes.session_adapter.mutate_composition", return_value={"status": "success"}) as mock_mutate:
            res = auth_client.post(
                "/api/v1/sessions/10/composition/mutate",
                json={"instance_id": "theme", "property": prop, "value": val}
            )
            assert res.status_code == 200
            mock_mutate.assert_called_once_with(10, "theme", prop, val)


# ============================================================================
# 3. Canonical Error Mapping for Invalid Theme Tokens
# ============================================================================

@pytest.mark.parametrize("prop,val,error_msg", [
    ("palette_family", "neon_cyber", "Invalid palette family 'neon_cyber'. Supported: creative, bold, warm, luxury, soft, modern_tech, organic, minimal, corporate"),
    ("color_primary", "not_a_hex", "Invalid hex color for color_primary: 'not_a_hex'. Must be in format #RRGGBB or #RGB."),
    ("color_accent", "#1234567", "Invalid hex color for color_accent: '#1234567'. Must be in format #RRGGBB or #RGB."),
    ("font_heading", "Papyrus", "Invalid heading font 'Papyrus'. Supported webfonts: DM Sans, Fira Code, Geist, Inter, JetBrains Mono, Lato, Lora, Manrope, Merriweather, Montserrat, Open Sans, Playfair Display, Plus Jakarta Sans, Poppins, Roboto, Space Grotesk"),
    ("density", "spacious_xl", "Invalid density 'spacious_xl'. Supported: airy, compact, standard"),
    ("corner_style", "circle", "Invalid corner style 'circle'. Supported: elegant, modern, pill, sharp, soft"),
    ("depth_level", "3d_floating", "Invalid depth level '3d_floating'. Supported: elevated, flat, floating, subtle"),
    ("unsupported_prop", "foo", "Property 'unsupported_prop' is not supported by the canonical theme schema."),
])
def test_theme_mutation_odoo_rejection_maps_to_422(auth_client, prop, val, error_msg):
    """Odoo business-level rejection messages are cleanly mapped to 422 with the exact detail."""
    # When SessionAdapter calls Odoo and gets an error dict, unwrap_composition_rpc raises HTTPException(422)
    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.mutate_composition", side_effect=HTTPException(status_code=422, detail=error_msg)):
        res = auth_client.post(
            "/api/v1/sessions/10/composition/mutate",
            json={"instance_id": "theme", "property": prop, "value": val}
        )
        assert res.status_code == 422
        assert res.json()["detail"] == error_msg


# ============================================================================
# 4. History Participation (Undo / Redo)
# ============================================================================

def test_undo_theme_mutation(auth_client):
    """Undo routes through canonical composition history."""
    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.undo_composition", return_value={"status": "success", "message": "Reverted to version v-uuid-42"}):
        res = auth_client.post("/api/v1/sessions/10/composition/undo")
        assert res.status_code == 200
        assert res.json()["status"] == "success"


def test_redo_theme_mutation(auth_client):
    """Redo routes through canonical composition history."""
    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.redo_composition", return_value={"status": "success", "message": "Forwarded to version v-uuid-43"}):
        res = auth_client.post("/api/v1/sessions/10/composition/redo")
        assert res.status_code == 200
        assert res.json()["status"] == "success"
