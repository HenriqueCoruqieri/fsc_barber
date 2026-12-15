# Cancelamento

| ID | Regra | Fonte |
|---|---|---|
| RN-CA-01 | Só reservas confirmadas (futuras) mostram o botão "Cancelar reserva". | `app/_components/booking-item.tsx:58,187` |
| RN-CA-02 | O cancelamento pede confirmação: "Confirmar cancelamento de reserva?" / "Após essa ação ser executada não poderá ser revertida". | `app/_components/booking-item.tsx:188-216` |
| RN-CA-03 | O servidor exige sessão: sem usuário, devolve `{ ok: false, code: "UNAUTHENTICATED" }` (sem lançar); a UI mostra o toast "Sua sessão expirou. Entre novamente para cancelar." e mantém o sheet aberto. | `app/_actions/delete-booking.ts:22-26`; `app/_components/booking-item.tsx:73`; `app/_constants/booking.ts:43` |
| RN-CA-04 | O id da reserva é validado como uuid; inválido devolve `{ ok: false, code: "INVALID" }`; a UI mostra o toast "Reserva inválida." e mantém o sheet aberto. | `app/_actions/delete-booking.ts:13,28-31`; `app/_components/booking-item.tsx:73`; `app/_constants/booking.ts:44` |
| RN-CA-05 | A exclusão é filtrada por `id` **e** `userId`: só o dono cancela. Reserva de outro usuário ou inexistente (inclusive já cancelada, por exemplo em outra aba) devolve `{ ok: false, code: "NOT_FOUND" }` depois de `revalidatePath("/")` e `revalidatePath("/bookings")`; a UI fecha o sheet e mostra o toast "Esta reserva já foi cancelada.". | `app/_actions/delete-booking.ts:33-44`; `app/_components/booking-item.tsx:68-72`; `app/_constants/booking.ts:42` |
| RN-CA-06 | Cancelar é exclusão física (`deleteMany`): não há histórico nem status "cancelada". | `app/_actions/delete-booking.ts:33` |
| RN-CA-07 | Sucesso: o servidor devolve `{ ok: true }` e chama `revalidatePath("/")` e `revalidatePath("/bookings")`; a UI fecha o sheet e mostra "Reserva cancelada com sucesso!". | `app/_components/booking-item.tsx:63-67`; `app/_actions/delete-booking.ts:40-41,46`; `app/_constants/booking.ts:41` |
| RN-CA-08 | Erro inesperado (exceção lançada, por exemplo falha de banco): toast "Erro ao cancelar reserva. Tente novamente", o sheet continua aberto e a UI chama `router.refresh()` para reconciliar a lista. | `app/_components/booking-item.tsx:74-78`; `app/_constants/booking.ts:45` |

## Observações
- O servidor não impede cancelar reserva passada (só a UI esconde o botão, RN-CA-01). Regra desejada: **Não definido**.

## Cancelamento pelo painel (OWNER)
Existe um segundo caminho de cancelamento: o `OWNER` da barbearia cancela reservas futuras pela Agenda do painel (`cancelPanelBooking`, `app/_actions/cancel-panel-booking.ts`), com regras próprias em RN-PA-48 a 52 ([`panel.md`](panel.md)): só `OWNER`, filtrado pelo `barbershopId` do vínculo e pela data futura no servidor, exclusão física sem e-mail ao cliente. As RN-CA-01 a 08 continuam valendo para o cancelamento feito pelo cliente em `/bookings`.

## Não definido
- Prazo mínimo de antecedência para cancelar.
- Cancelar reserva já concluída.
- Registro histórico de cancelamentos e notificação à barbearia.
