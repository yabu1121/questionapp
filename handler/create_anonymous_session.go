package handler

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"log/slog"
	"net/http"

	"github.com/go-sql-driver/mysql"
)

const anonymousDisplayName = "ゲスト"

func newGuestHandle() (string, error) {
	b := make([]byte, 6)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return "guest-" + hex.EncodeToString(b), nil
}

func CreateAnonymousSession(db *sql.DB, logger *slog.Logger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		query := `insert into users (name, display_name, handle) values (?, ?, ?)`

		var userID int64
		for attempt := 0; attempt < 3; attempt++ {
			handle, err := newGuestHandle()
			if err != nil {
				logger.ErrorContext(r.Context(), "failed to generate guest handle", "error", err)
				http.Error(w, "internal server error", http.StatusInternalServerError)
				return
			}

			result, err := db.ExecContext(r.Context(), query, anonymousDisplayName, anonymousDisplayName, handle)
			if err != nil {
				var mysqlErr *mysql.MySQLError
				if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
					continue
				}
				logger.ErrorContext(r.Context(), "failed to create anonymous user", "error", err)
				http.Error(w, "internal server error", http.StatusInternalServerError)
				return
			}

			userID, err = result.LastInsertId()
			if err != nil {
				logger.ErrorContext(r.Context(), "failed to read anonymous user id", "error", err)
				http.Error(w, "internal server error", http.StatusInternalServerError)
				return
			}
			break
		}

		if userID == 0 {
			logger.ErrorContext(r.Context(), "failed to create anonymous user after retries")
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		if err := startSession(r.Context(), db, w, userID, anonymousSessionDuration); err != nil {
			logger.ErrorContext(r.Context(), "failed to create anonymous session", "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		logger.InfoContext(r.Context(), "anonymous user created", "user_id", userID)
		w.WriteHeader(http.StatusCreated)
	}
}
