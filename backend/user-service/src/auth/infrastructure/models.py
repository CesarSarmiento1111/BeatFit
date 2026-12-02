from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, UniqueConstraint

from src.core.database import Base


class SpotifyToken(Base):
    """Tokens OAuth históricos de Spotify por usuario."""

    __tablename__ = "spotify_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    access_token = Column(String, nullable=False)
    refresh_token = Column(String, nullable=False)


class LocalAuthCredential(Base):
    """Credenciales de autenticación local, separadas de las preferencias."""

    __tablename__ = "local_auth_credentials"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class RegistrationTermsAcceptance(Base):
    """Prueba de la versión de términos aceptada durante el registro."""

    __tablename__ = "registration_terms_acceptances"
    __table_args__ = (UniqueConstraint("user_id", "terms_version", name="uq_registration_terms_user_version"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("local_auth_credentials.user_id"), nullable=False, index=True)
    terms_version = Column(String(80), nullable=False)
    accepted_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class RefreshTokenSession(Base):
    """Refresh tokens para permitir rotación y revocación."""

    __tablename__ = "refresh_token_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    token_id = Column(String, unique=True, nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True), nullable=True)
    replaced_by_token_id = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
