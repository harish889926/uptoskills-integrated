"""Merged-monorepo role contract: web roles -> security-gateway RBAC roles."""
from app.security.auth import normalize_role
from app.security.rbac import has_permission


def test_candidate_maps_to_user_without_interns_os_access():
    assert normalize_role("candidate") == "user"
    assert has_permission(normalize_role("candidate"), "ai:public")
    assert not has_permission(normalize_role("candidate"), "ai:interns_os")


def test_team_lead_maps_to_intern_with_interns_os_access():
    assert normalize_role("team_lead") == "intern"
    assert has_permission(normalize_role("team_lead"), "ai:interns_os")
