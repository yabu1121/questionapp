package database

import (
	"crypto/tls"
	"crypto/x509"
	_ "embed"
	"errors"

	"github.com/go-sql-driver/mysql"
)

//go:embed rds-global-bundle.pem
var rdsCABundle []byte

const RDSTLSConfigName = "rds"

func RegisterRDSTLS() error {
	pool := x509.NewCertPool()
	if ok := pool.AppendCertsFromPEM(rdsCABundle); !ok {
		return errors.New("failed to load RDS CA Bundle")
	}

	return mysql.RegisterTLSConfig(RDSTLSConfigName, &tls.Config{
		RootCAs:    pool,
		MinVersion: tls.VersionTLS12,
	})
}
