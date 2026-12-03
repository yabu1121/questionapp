package config

import (
	"errors"
	"fmt"
	"os"
	"strings"
)

const MaxCreateCommentRequestBodyBytes = 1 << 20
const MaxCreateFollowRequestBodyBytes = 1 << 20
const MaxCreateLanguageRequestBodyBytes = 1 << 20
const MaxCreateQuestionnaireLikeRequestBodyBytes = 1 << 20
const MaxCreateQuestionnaireRequestBodyBytes = 1 << 20
const MaxSignupRequestBodyBytes = 1 << 20
const MaxCreateVoteRequestBodyBytes = 1 << 20

const MaxPatchQuestionnaireStatusRequestBodyBytes = 1 << 20
const MaxPatchUserProfileRequestBodyBytes = 1 << 20
const MaxPatchUserSettingRequestBodyBytes = 1 << 20

const MaxUpsertUserNotificationSettingRequestBodyBytes = 1 << 20
const MaxUpsertUserSettingRequestBodyBytes = 1 << 20

const MaxLoginRequestBodyBytes = 1 << 20
const MaxPutMeProfileRequestBodyBytes = 1 << 20
const MaxCreateEmailLoginRequestBodyBytes = 1 << 20

type Config struct {
	AppEnv       string
	DBDSN        string
	APIAddress   string
	PprofAddress string
	IsDevelop    bool
}

func Load() (Config, error) {
	appEnv := os.Getenv("APP_ENV")
	var dbDSN string
	apiAddress := os.Getenv("API_ADDRESS")
	pprofAddress := os.Getenv("PPROF_ADDRESS")
	isDevelop := appEnv == "development"

	var username, password, host, port, database string
	tls := "rds"

	if isDevelop {
		tls = "false"
		username = os.Getenv("DEV_DB_USERNAME")
		password = os.Getenv("DEV_DB_PASSWORD")
		host = os.Getenv("DEV_DB_HOST")
		port = os.Getenv("DEV_DB_PORT")
		database = os.Getenv("DEV_DB_DATABASE")
	} else {
		username = os.Getenv("DB_USERNAME")
		password = os.Getenv("DB_PASSWORD")
		host = os.Getenv("DB_HOST")
		port = os.Getenv("DB_PORT")
		database = os.Getenv("DB_DATABASE")

	}
	dbDSN = fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?tls=%s&parseTime=true",
		username,
		password,
		host,
		port,
		database,
		tls,
	)

	if strings.TrimSpace(apiAddress) == "" {
		return Config{}, errors.New("API_ADDRESS is required")
	}
	if isDevelop && strings.TrimSpace(pprofAddress) == "" {
		return Config{}, errors.New("PPROF_ADDRESS is required in development")
	}
	if username == "" || password == "" || host == "" || port == "" || database == "" {
		return Config{}, errors.New("database configuration is incomplete")
	}

	cfg := Config{
		AppEnv:       appEnv,
		DBDSN:        dbDSN,
		APIAddress:   apiAddress,
		PprofAddress: pprofAddress,
		IsDevelop:    isDevelop,
	}
	return cfg, nil
}
