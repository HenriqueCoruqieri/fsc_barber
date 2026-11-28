# 0010 — Violeta como `--primary` do tema

- Status: aceita
- Data: 2026-11-27

## Contexto

A cor de ação/destaque do app (violeta) estava fixa como `violet-500` em cerca de 10 lugares, inclusive em arquivos de `app/_components/ui/` (`badge.tsx`, `calendar.tsx`), que tinham sido customizados em relação ao shadcn. Botões levavam `className="bg-violet-500 text-white"`. Nos horários do sheet de reserva, o `bg-violet-500` se sobrepunha à variante e todos os horários pareciam selecionados.

## Decisão

- `--primary: oklch(0.606 0.25 292.717)` (violet-500 do Tailwind v4, valor literal) e `--primary-foreground: oklch(0.985 0 0)` em `:root` e `.dark` (`app/globals.css`).
- `--ring` continua cinza.
- Componentes usam só tokens (`bg-primary`, `text-primary`, `fill-primary`, `text-primary-foreground`) ou a variante `default` do `Button`/`Badge`. `ui/badge.tsx` e `ui/calendar.tsx` voltam às classes do shadcn.
- O valor é literal porque o Tailwind v4 só emite as variáveis `--color-violet-*` quando usadas por utilitários.

## Alternativas consideradas

- Token `--brand` próprio (e/ou variante `brand` no `Button`): sem efeitos colaterais em quem já usa `primary`, mas manteria `ui/` customizado e `className` de cor nos botões. Descartada pelo usuário.

## Consequências

- Tudo que usa `primary` fica violeta. Efeitos visuais aceitos: botões "Entrar" e "Cadastrar" do dialog de login (antes quase brancos), estrela do card de barbearia, variantes `link` de `Button` e `Badge`.
- Horários do sheet de reserva: só o selecionado fica violeta (`default`), os demais ficam `outline`.
- Convenção: sem `violet-*` nem cores literais da paleta em componentes (ver `rules.md`).
- Contraste: violet-500 com texto claro dá cerca de 4,2:1, abaixo do AA (4,5:1) para texto pequeno. Já era assim antes (o `bg-violet-500 text-white` anterior tinha o mesmo contraste). Opção futura: usar violet-600 em `--primary`.
- Tema claro não é funcional (app sempre `dark`); `:root` recebe o mesmo valor só por coerência.
