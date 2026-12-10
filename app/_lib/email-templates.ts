interface EmailContent {
  subject: string
  html: string
  text: string
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const buildHtml = (
  title: string,
  intro: string,
  action: string,
  url: string,
  footer: string,
) => {
  const safeUrl = escapeHtml(url)
  return `<div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
<h1 style="font-size: 20px;">${title}</h1>
<p>${intro}</p>
<p><a href="${safeUrl}" style="display: inline-block; padding: 12px 20px; background: #7c3aed; color: #ffffff; text-decoration: none; border-radius: 6px;">${action}</a></p>
<p style="font-size: 13px; color: #555555;">Se o botão não funcionar, copie e cole este endereço no navegador:<br>${safeUrl}</p>
<p style="font-size: 13px; color: #555555;">${footer}</p>
</div>`
}

export const verificationEmail = (url: string): EmailContent => ({
  subject: "Confirme seu e-mail - FSC Barber",
  html: buildHtml(
    "Confirme seu e-mail",
    "Use o botão abaixo para confirmar seu e-mail e poder fazer reservas. O link vale por 24 horas.",
    "Confirmar e-mail",
    url,
    "Se você não criou uma conta no FSC Barber, ignore esta mensagem.",
  ),
  text: `Confirme seu e-mail para poder fazer reservas no FSC Barber. O link vale por 24 horas.\n\n${url}\n\nSe você não criou uma conta no FSC Barber, ignore esta mensagem.`,
})

export const passwordResetEmail = (url: string): EmailContent => ({
  subject: "Redefinição de senha - FSC Barber",
  html: buildHtml(
    "Redefina sua senha",
    "Recebemos um pedido para redefinir sua senha. Use o botão abaixo para escolher uma nova. O link vale por 1 hora.",
    "Redefinir senha",
    url,
    "Se você não pediu a redefinição, ignore esta mensagem. Sua senha continua a mesma.",
  ),
  text: `Recebemos um pedido para redefinir sua senha no FSC Barber. O link vale por 1 hora.\n\n${url}\n\nSe você não pediu a redefinição, ignore esta mensagem. Sua senha continua a mesma.`,
})

export const teamSetupEmail = (
  url: string,
  barbershopName: string,
): EmailContent => {
  const name = escapeHtml(barbershopName)
  return {
    subject: `Convite para a equipe da ${barbershopName}`,
    html: buildHtml(
      "Você foi convidado",
      `Você foi convidado para a equipe da <strong>${name}</strong>. Use o botão abaixo para criar sua senha e acessar o painel. O link vale por 5 dias.`,
      "Criar minha senha",
      url,
      "Se você não esperava este convite, ignore esta mensagem.",
    ),
    text: `Você foi convidado para a equipe da ${barbershopName} no FSC Barber. Use o link para criar sua senha e acessar o painel. O link vale por 5 dias.\n\n${url}\n\nSe você não esperava este convite, ignore esta mensagem.`,
  }
}

export const teamAddedEmail = (
  url: string,
  barbershopName: string,
): EmailContent => {
  const name = escapeHtml(barbershopName)
  return {
    subject: `Você foi adicionado à equipe da ${barbershopName}`,
    html: buildHtml(
      "Você entrou para a equipe",
      `Você foi adicionado à equipe da <strong>${name}</strong>. Entre com a sua conta atual para acessar o painel.`,
      "Abrir painel",
      url,
      "Se você não esperava isto, fale com o administrador da barbearia.",
    ),
    text: `Você foi adicionado à equipe da ${barbershopName} no FSC Barber. Entre com a sua conta atual para acessar o painel.\n\n${url}\n\nSe você não esperava isto, fale com o administrador da barbearia.`,
  }
}
