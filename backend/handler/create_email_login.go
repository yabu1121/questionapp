package handler

import (
	"database/sql"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/mail"
	"questionapp/config"
	"questionapp/middleware"
	"strings"
	"unicode/utf8"

	"github.com/go-sql-driver/mysql"
)

type createEmailLoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (r *createEmailLoginRequest) Normalize() {
	r.Email = strings.TrimSpace(r.Email)
}

func (r createEmailLoginRequest) Validate() error {
	if r.Email == "" {
		return errors.New("email is required")
	}
	if utf8.RuneCountInString(r.Email) > 255 {
		return errors.New("email must be 255 characters or less")
	}
	if address, err := mail.ParseAddress(r.Email); err != nil || address.Address != r.Email {
		return errors.New("email has an invalid format")
	}
	if n := len([]byte(r.Password)); n < 8 || n > 72 {
		return errors.New("password must be between 8 and 72 bytes")
	}
	return nil
}

func CreateEmailLogin(db *sql.DB, logger *slog.Logger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		r.Body = http.MaxBytesReader(w, r.Body, config.MaxCreateEmailLoginRequestBodyBytes)

		userID, ok := middleware.AuthenticatedUserID(r.Context())
		if !ok {
			logger.ErrorContext(r.Context(), "authenticated user id is missing from request context")
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		var req createEmailLoginRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			logger.InfoContext(r.Context(), "failed to decode create email login request", "user_id", userID, "error", err)
			http.Error(w, "request body must be valid JSON", http.StatusBadRequest)
			return
		}
		req.Normalize()
		if err := req.Validate(); err != nil {
			logger.InfoContext(r.Context(), "create email login request validation failed", "user_id", userID, "error", err)
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		hashed, err := password2hash(req.Password)
		if err != nil {
			logger.ErrorContext(r.Context(), "failed to hash password", "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		query := `update users set email = ?, hashed_password = ? where id = ? and email is null`
		result, err := db.ExecContext(r.Context(), query, req.Email, hashed, userID)
		if err != nil {
			var mysqlErr *mysql.MySQLError
			if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
				logger.InfoContext(r.Context(), "email already exists when creating email login", "user_id", userID)
				http.Error(w, "email already exists", http.StatusConflict)
				return
			}
			logger.ErrorContext(r.Context(), "failed to create email login", "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		n, err := result.RowsAffected()
		if err != nil {
			logger.ErrorContext(r.Context(), "failed to read affected rows after creating email login", "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}
		if n == 0 {
			logger.InfoContext(r.Context(), "email login already exists", "user_id", userID)
			http.Error(w, "email login already exists", http.StatusConflict)
			return
		}

		logger.InfoContext(r.Context(), "email login created", "user_id", userID)
		w.WriteHeader(http.StatusCreated)
	}
}
