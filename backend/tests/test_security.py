from app.core.security import (
    create_session_token,
    decode_session_token,
    get_password_hash,
    verify_password,
)


def test_argon2_password_hashing():
    """Test Argon2id password hashing and validation."""
    password = "SuperSecretPassword123!"
    hashed = get_password_hash(password)

    # Must start with argon2id signature
    assert hashed.startswith("$argon2id$")
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_session_token_flow():
    """Test session token generation and verification."""
    user_id = "00000000-0000-0000-0000-000000000001"
    email = "admin@example.com"

    token = create_session_token(subject=user_id, email=email)
    assert isinstance(token, str)

    payload = decode_session_token(token)
    assert payload is not None
    assert payload["sub"] == user_id
    assert payload["email"] == email
    assert payload["type"] == "session"

    # Corrupt token
    corrupted_token = token + "corrupt"
    assert decode_session_token(corrupted_token) is None
