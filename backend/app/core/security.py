"""
Password hashing utilities.

Uses bcrypt directly rather than passlib's CryptContext wrapper, because
passlib<=1.7.4 reads bcrypt.__about__.__version__, which was removed in
bcrypt>=4.1. That combination raises AttributeError/ValueError at runtime
on a fresh `pip install`. Calling bcrypt directly avoids the issue and
has no other downsides for this project.
"""

import bcrypt


def hash_password(password: str) -> str:
    pw_bytes = password.encode("utf-8")[:72]  # bcrypt's hard limit
    hashed = bcrypt.hashpw(pw_bytes, bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    pw_bytes = password.encode("utf-8")[:72]
    try:
        return bcrypt.checkpw(pw_bytes, hashed.encode("utf-8"))
    except (ValueError, TypeError):
        return False
