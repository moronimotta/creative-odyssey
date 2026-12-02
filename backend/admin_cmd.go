package main

import (
	"bufio"
	"errors"
	"fmt"
	"net/mail"
	"os"
	"os/exec"
	"strings"
	"time"
	"unicode/utf8"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"creativeodyssey/db"
)

const usage = `Usage:
  go run . migrate              create or update the database tables (run before deploying schema changes)
  go run . admin grant EMAIL    make an account an admin (creates the account if it doesn't exist)
  go run . admin revoke EMAIL   take admin rights away
  go run . admin list           show all admins`

// runCommand handles command-line tasks instead of starting the server. Returns the exit code.
func runCommand(database *gorm.DB, args []string) int {
	if len(args) == 1 && args[0] == "migrate" {
		if err := db.Migrate(database); err != nil {
			fmt.Fprintln(os.Stderr, "error:", err)
			return 1
		}
		fmt.Println("Tables are up to date.")
		return 0
	}
	if args[0] == "admin" {
		// Admin commands may be the first thing run against a fresh database.
		if err := db.Migrate(database); err != nil {
			fmt.Fprintln(os.Stderr, "error:", err)
			return 1
		}
	}
	if len(args) < 2 || args[0] != "admin" {
		fmt.Fprintln(os.Stderr, usage)
		return 2
	}
	var err error
	switch {
	case args[1] == "list" && len(args) == 2:
		err = listAdmins(database)
	case args[1] == "grant" && len(args) == 3:
		err = grantAdmin(database, strings.ToLower(strings.TrimSpace(args[2])))
	case args[1] == "revoke" && len(args) == 3:
		err = setAdmin(database, strings.ToLower(strings.TrimSpace(args[2])), false)
	default:
		fmt.Fprintln(os.Stderr, usage)
		return 2
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		return 1
	}
	return 0
}

func listAdmins(database *gorm.DB) error {
	var admins []db.User
	if err := database.Where("is_admin = ?", true).Order("id").Find(&admins).Error; err != nil {
		return err
	}
	if len(admins) == 0 {
		fmt.Println("No admins yet. Make one with: go run . admin grant EMAIL")
	}
	for _, u := range admins {
		fmt.Printf("👑 %s <%s>\n", u.Name, u.Email)
	}
	return nil
}

func setAdmin(database *gorm.DB, email string, admin bool) error {
	updates := map[string]any{"is_admin": admin}
	if admin { // the owner vouches for this address
		updates["email_verified_at"] = gorm.Expr("COALESCE(email_verified_at, CURRENT_TIMESTAMP)")
	}
	res := database.Model(&db.User{}).Where("email = ?", email).Updates(updates)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return fmt.Errorf("no account with email %s", email)
	}
	if admin {
		fmt.Printf("👑 %s is now an admin. Reload the site to see the crown.\n", email)
	} else {
		fmt.Printf("%s is no longer an admin.\n", email)
	}
	return nil
}

// grantAdmin promotes an existing account, or creates a new admin account,
// asking for the name and password in the terminal (the password isn't echoed).
func grantAdmin(database *gorm.DB, email string) error {
	if _, err := mail.ParseAddress(email); err != nil {
		return fmt.Errorf("%q isn't a valid email address", email)
	}
	var existing db.User
	err := database.Where("email = ?", email).First(&existing).Error
	if err == nil {
		return setAdmin(database, email, true)
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	fmt.Printf("No account for %s yet, so let's create one.\n", email)
	in := bufio.NewReader(os.Stdin)
	fmt.Print("Display name: ")
	name, _ := in.ReadString('\n')
	name = strings.TrimSpace(name)
	if name == "" || utf8.RuneCountInString(name) > 60 {
		return errors.New("the name must be 1 to 60 characters")
	}
	pw, err := readPassword(in, "Password (8–72 characters): ")
	if err != nil {
		return err
	}
	if len(pw) < 8 || len(pw) > 72 {
		return errors.New("the password must be 8 to 72 characters")
	}
	again, err := readPassword(in, "Password again: ")
	if err != nil {
		return err
	}
	if again != pw {
		return errors.New("the passwords don't match")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(pw), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	now := time.Now()
	u := db.User{Name: name, Email: email, PasswordHash: string(hash), IsAdmin: true, EmailVerifiedAt: &now}
	if err := database.Create(&u).Error; err != nil {
		return err
	}
	fmt.Printf("👑 Created admin account %s <%s>. Log in on the site with this email and password.\n", name, email)
	return nil
}

// readPassword reads a line with terminal echo turned off (stty), so the password isn't shown.
func readPassword(in *bufio.Reader, prompt string) (string, error) {
	fmt.Print(prompt)
	off := exec.Command("stty", "-echo")
	off.Stdin = os.Stdin
	if err := off.Run(); err != nil {
		return "", errors.New("run this in a terminal so the password can be typed privately")
	}
	defer func() {
		on := exec.Command("stty", "echo")
		on.Stdin = os.Stdin
		_ = on.Run()
		fmt.Println()
	}()
	line, err := in.ReadString('\n')
	return strings.TrimRight(line, "\r\n"), err
}
