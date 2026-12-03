resource "aws_db_subnet_group" "main" {
  name       = "questionapp-db-subnet-group"
  subnet_ids = aws_subnet.private[*].id

  tags = { Name = "questionapp-db-subnet-group" }
}

resource "aws_db_instance" "main" {
  identifier     = "questionapp-db"
  engine         = "mysql"
  engine_version = "8.4"
  instance_class = "db.t4g.micro"

  allocated_storage = 20
  storage_type      = "gp3"

  db_name                     = "questionapp"
  username                    = "admin"
  manage_master_user_password = true

  db_subnet_group_name   = aws_db_subnet_group.main.name
  publicly_accessible    = false
  vpc_security_group_ids = [aws_security_group.rds.id]

  multi_az                = false
  backup_retention_period = 0
  skip_final_snapshot     = true
  deletion_protection     = false

  tags = { Name = "questionapp-db" }
}
