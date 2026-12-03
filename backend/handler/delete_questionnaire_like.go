package handler

import (
	"database/sql"
	"log/slog"
	"net/http"
	"questionapp/middleware"
	"strconv"
)

func DeleteQuestionnaireLike(db *sql.DB, logger *slog.Logger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, ok := middleware.AuthenticatedUserID(r.Context())
		if !ok {
			logger.ErrorContext(r.Context(), "authenticated user id is missing from request context")
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		stringQuestionnaireID := r.PathValue("questionnaire_id")

		questionnaireID, err := strconv.ParseInt(stringQuestionnaireID, 10, 64)
		if err != nil || questionnaireID <= 0 {
			logger.InfoContext(r.Context(), "invalid questionnaire id for questionnaire like deletion", "questionnaire_id", stringQuestionnaireID)
			http.Error(w, "questionnaire_id must be a positive integer", http.StatusBadRequest)
			return
		}

		query := `delete from questionnaire_like where questionnaire_id = ? and user_id = ?`

		result, err := db.ExecContext(r.Context(), query, questionnaireID, userID)
		if err != nil {
			logger.ErrorContext(r.Context(), "failed to delete questionnaire like", "questionnaire_id", questionnaireID, "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		count, err := result.RowsAffected()
		if err != nil {
			logger.ErrorContext(r.Context(), "failed to read affected rows after deleting questionnaire like", "questionnaire_id", questionnaireID, "user_id", userID, "error", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		if count == 0 {
			logger.InfoContext(r.Context(), "questionnaire like not found for deletion", "questionnaire_id", questionnaireID, "user_id", userID)
			http.Error(w, "questionnaire like not found", http.StatusNotFound)
			return
		}

		w.WriteHeader(http.StatusNoContent)
	}
}
