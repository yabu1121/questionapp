package handler

import (
	"context"
	"database/sql"
	"net/http"
	"time"
)

const (
	loginSessionDuration     = 72 * time.Hour
	anonymousSessionDuration = 365 * 24 * time.Hour
)

func startSession(ctx context.Context, db *sql.DB, w http.ResponseWriter, userID int64, validTime time.Duration) error {
	rawToken, tokenHash, err := generateSessionTokens()
	if err != nil {
		return err
	}

	expiresAt := time.Now().UTC().Add(validTime)
	query := `insert into sessions (token_hash, user_id, expires_at) values (?, ?, ?)`
	if _, err := db.ExecContext(ctx, query, tokenHash[:], userID, expiresAt); err != nil {
		return err
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "questionnaire_session",
		Value:    rawToken,
		Path:     "/",
		HttpOnly: true,
		Secure:   !isDevelopment(),
		SameSite: http.SameSiteLaxMode,
		Expires:  expiresAt,
		MaxAge:   int(validTime.Seconds()),
	})
	return nil
}
