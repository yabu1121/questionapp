package handler

import (
	"database/sql"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"questionapp/config"
	"questionapp/middleware"
	"strings"
	"time"
	"unicode/utf8"
)

type putMeProfileRequest struct {
	DisplayName string  `json:"display_name"`
	BirthYear   *int    `json:"birth_year"`
	BirthMonth  *int    `json:"birth_month"`
	Prefecture  *int    `json:"prefecture"`
	Gender      *string `json:"gender"`
}

func (r *putMeProfileRequest) Normalize() {
	r.DisplayName = strings.TrimSpace(r.DisplayName)
}

func (r putMeProfileRequest) Validate(now time.Time) error {
	if r.DisplayName == "" {
		return errors.New("display_name is required")
	}
	if utf8.RuneCountInString(r.DisplayName) > 20 {
		return errors.New("display_name must be 20 characters or less")
	}
	if (r.BirthYear == nil) != (r.BirthMonth == nil) {
		return errors.New("birth_year and birth_month must be given together")
	}
	if r.BirthYear != nil {
		if *r.BirthYear < 1900 || *r.BirthYear > now.Year() {
			return errors.New("birth_year is out of range")
		}
		if *r.BirthMonth < 1 || *r.BirthMonth > 12 {
			return errors.New("birth_month must be between 1 and 12")
		}
		if *r.BirthYear == now.Year() && *r.BirthMonth > int(now.Month()) {
			return errors.New("birth month must not be in the future")
		}
	}
	if r.Prefecture != nil && (*r.Prefecture < 1 || *r.Prefecture > 47) {
		return errors.New("prefecture must be a JIS code between 1 and 47")
	}
	if r.Gender != nil {
		switch *r.Gender {
		case "male", "female", "other":
		default:
			return errors.New("gender must be male, female, or other")
		}
	}
	return nil
}

func PutMeProfile(db *sql.DB, logger *slog.Logger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		r.Body = http.MaxBytesReader(w, r.Body, config.MaxPutMeProfileRequestBodyBytes)

		userID, ok := middleware.AuthenticatedUserID(r.Context())
		if !ok {
			logger.ErrorContext(r.Context(), "authenticated user id is missing from request context")
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		var req putMeProfileRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			logger.InfoContext(r.Context(), "failed to decode profile request", "user_id", userID, "error", err)
			http.Error(w, "request body must be valid JSON", http.StatusBadRequest)
			return
		}
		req.Normalize()
		if err := req.Validate(time.Now()); err != nil {
			logger.InfoContext(r.Context(), "profile request validation failed", "user_id", userID, "error", err)
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		query := `
		update users
		set
			name = ?,
			display_name = ?,
			birth_year = ?,
			birth_month = ?,
			prefecture = ?,
			gender = ?,
			profile_completed_at = coalesce(profile_completed_at, current_timestamp(6))
		where id = ?
		`
		result, err := db.ExecContext(r.Context(), query,
			req.DisplayName, req.DisplayName, req.BirthYear, req.BirthMonth, req.Prefecture, req.Gender, userID)
		if err != nil {
			logger.ErrorContext(r.Context(), "failed to update profile", "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}
		if n, err := result.RowsAffected(); err == nil && n == 0 {
			var exists bool
			if err := db.QueryRowContext(r.Context(), `select exists(select 1 from users where id = ?)`, userID).Scan(&exists); err != nil || !exists {
				http.Error(w, "authentication required", http.StatusUnauthorized)
				return
			}
		}

		logger.InfoContext(r.Context(), "profile updated", "user_id", userID)
		w.WriteHeader(http.StatusNoContent)
	}
}
