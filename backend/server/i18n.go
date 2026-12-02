package server

import (
	"strings"

	"github.com/gin-gonic/gin"
)

// The site speaks English and Brazilian Portuguese. The front end sends its language in the
// X-Lang header; error messages and emails come back in that language. English is the key.

func langOf(c *gin.Context) string {
	if l := strings.ToLower(c.GetHeader("X-Lang")); l == "pt" || l == "en" {
		return l
	}
	if strings.HasPrefix(strings.ToLower(c.GetHeader("Accept-Language")), "pt") {
		return "pt"
	}
	return "en"
}

// tr translates a message for this request (English when there's no translation).
func tr(c *gin.Context, en string) string {
	if c != nil && langOf(c) == "pt" {
		if pt, ok := ptMessages[en]; ok {
			return pt
		}
	}
	return en
}

var ptMessages = map[string]string{
	"An account with that email already exists. Try logging in.":  "Já existe uma conta com esse e-mail. Tente entrar.",
	"Content-Type must be application/json":                       "O Content-Type precisa ser application/json",
	"Donations aren't set up yet. Thank you for wanting to help!": "As doações ainda não estão configuradas. Obrigado por querer ajudar!",
	"Nothing selected.":                              "Nada selecionado.",
	"Only admins can do that.":                       "Só administradores podem fazer isso.",
	"Pick a category.":                               "Escolha uma categoria.",
	"Please choose an amount between $1 and $1,000.": "Escolha um valor entre US$ 1 e US$ 1.000.",
	"Please confirm your email address first. We sent you a link when you signed up.":          "Confirme seu endereço de e-mail primeiro. Enviamos um link quando você se cadastrou.",
	"Please enter a valid email address.":                                                      "Digite um endereço de e-mail válido.",
	"Please give a name of up to 60 characters.":                                               "Informe um nome com até 60 caracteres.",
	"Please log in to continue.":                                                               "Entre na sua conta para continuar.",
	"Something went wrong on our side. Please try again.":                                      "Algo deu errado do nosso lado. Tente novamente.",
	"That email and password don't match an account.":                                          "Esse e-mail e essa senha não correspondem a nenhuma conta.",
	"That post doesn't exist (or was deleted).":                                                "Essa publicação não existe (ou foi apagada).",
	"That reply doesn't exist (or was deleted).":                                               "Essa resposta não existe (ou foi apagada).",
	"That thread doesn't exist (or was deleted).":                                              "Esse tópico não existe (ou foi apagado).",
	"This confirmation link has expired or was already used. Log in and ask for a new one.":    "Este link de confirmação expirou ou já foi usado. Entre na sua conta e peça um novo.",
	"This reset link has expired or was already used. Ask for a new one.":                      "Este link de redefinição expirou ou já foi usado. Peça um novo.",
	"Too many attempts. Please wait a few minutes and try again.":                              "Muitas tentativas. Espere alguns minutos e tente de novo.",
	"Too many attempts. Please wait a while and try again.":                                    "Muitas tentativas. Espere um pouco e tente de novo.",
	"We couldn't reach the payment page just now. Please try again in a moment.":               "Não conseguimos abrir a página de pagamento agora. Tente de novo daqui a pouco.",
	"We've sent a few emails already. Please check your spam folder, or try again in an hour.": "Já enviamos alguns e-mails. Confira sua pasta de spam ou tente de novo daqui a uma hora.",
	"Write something in your reply (up to 10,000 characters).":                                 "Escreva algo na sua resposta (até 10.000 caracteres).",
	"Write something in the post (up to 10,000 characters).":                                   "Escreva algo na publicação (até 10.000 caracteres).",
	"The title should be 5 to 150 characters.":                                                 "O título deve ter de 5 a 150 caracteres.",
	"You can only delete your own posts.":                                                      "Você só pode apagar suas próprias publicações.",
	"You can only edit your own posts.":                                                        "Você só pode editar suas próprias publicações.",
	"You're posting very quickly. Please wait a few minutes.":                                  "Você está publicando muito rápido. Espere alguns minutos.",
	"Your password needs 8 to 72 characters.":                                                  "Sua senha precisa ter de 8 a 72 caracteres.",
	"cross-site request refused":                                                               "pedido de outro site recusado",
	"invalid JSON body":                                                                        "corpo JSON inválido",
	"invalid request":                                                                          "pedido inválido",
	"not found":                                                                                "não encontrado",
	"progress is too large":                                                                    "o progresso é grande demais",
	"sort must be latest, top or unanswered":                                                   "a ordenação deve ser latest, top ou unanswered",
	"unknown category":                                                                         "categoria desconhecida",
	"If an account uses that email, a reset link is on its way. It works for 1 hour.":          "Se houver uma conta com esse e-mail, um link de redefinição está a caminho. Ele vale por 1 hora.",
	"The dictionary hasn't been built yet. Run ruby tools/build_content.rb.":                   "O dicionário ainda não foi gerado. Rode ruby tools/build_content.rb.",
	`body must be {"kind": "t" or "r", "id": …}`:                                               `o corpo deve ser {"kind": "t" ou "r", "id": …}`,
	`body must be {"progress": {...}}`:                                                         `o corpo deve ser {"progress": {...}}`,
	`body must be {"threads": [...], "replies": [...], "user_id": …}`:                          `o corpo deve ser {"threads": [...], "replies": [...], "user_id": …}`,
}
