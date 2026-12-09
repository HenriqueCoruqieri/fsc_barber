import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form"
import { PlusIcon, StoreIcon, XIcon } from "lucide-react"
import DescribedFormControl from "./described-form-control"
import PanelServiceImagePreview from "./panel-service-image-preview"
import { Button } from "./ui/button"
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { isAllowedImageUrl } from "../_lib/image-url"
import {
  PANEL_BARBERSHOP_MAX_PHONES,
  type PanelBarbershopFormInput,
} from "../_lib/panel-barbershop-schemas"

const PANEL_BARBERSHOP_IMAGE_SUPPORT_ID = "barbershop-image-support"

interface PanelBarbershopDataFieldsProps {
  form: UseFormReturn<PanelBarbershopFormInput>
}

const PanelBarbershopDataFields = ({
  form,
}: PanelBarbershopDataFieldsProps) => {
  const imageUrl = useWatch({ control: form.control, name: "imageUrl" }).trim()
  const phones = useFieldArray({ control: form.control, name: "phones" })
  const phonesRootMessage = form.formState.errors.phones?.root?.message

  const revalidatePhones = () => {
    const names = phones.fields.flatMap((_, index) => {
      const name = `phones.${index}.value` as const
      const state = form.getFieldState(name, form.formState)
      return state.error || state.isTouched ? [name] : []
    })
    if (names.length > 0) void form.trigger(names)
  }

  const handlePhoneChange = () => revalidatePhones()

  const handleRemovePhone = (index: number) => {
    phones.remove(index)
    form.setFocus(`phones.${Math.max(index - 1, 0)}.value`)
  }

  return (
    <div className="bg-card flex flex-col gap-5 rounded-xl border p-4">
      <div className="flex flex-col gap-3">
        <PanelServiceImagePreview
          key={imageUrl}
          url={imageUrl}
          valid={imageUrl.length <= 500 && isAllowedImageUrl(imageUrl)}
          title="Imagem da barbearia"
          supportId={PANEL_BARBERSHOP_IMAGE_SUPPORT_ID}
          icon={<StoreIcon className="size-8" aria-hidden="true" />}
        />
        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem className="gap-2">
              <FormLabel className="text-sm font-medium">
                URL da imagem
              </FormLabel>
              <DescribedFormControl hintId={PANEL_BARBERSHOP_IMAGE_SUPPORT_ID}>
                <Input
                  {...field}
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="https://utfs.io/f/..."
                />
              </DescribedFormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem className="gap-2">
            <FormLabel className="text-sm font-medium">Nome</FormLabel>
            <FormControl>
              <Input
                {...field}
                autoComplete="off"
                placeholder="Ex.: Barbearia Vintage"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem className="gap-2">
            <FormLabel className="text-sm font-medium">Descrição</FormLabel>
            <FormControl>
              <Textarea
                {...field}
                rows={4}
                className="min-h-24 resize-none"
                placeholder="Conte um pouco sobre a barbearia"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="address"
        render={({ field }) => (
          <FormItem className="gap-2">
            <FormLabel className="text-sm font-medium">Endereço</FormLabel>
            <FormControl>
              <Input
                {...field}
                autoComplete="off"
                placeholder="Rua, número · Bairro"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-sm font-medium">Telefones</legend>
        {phones.fields.map((phone, index) => (
          <div key={phone.id} className="flex items-start gap-2">
            <FormField
              control={form.control}
              name={`phones.${index}.value`}
              render={({ field }) => (
                <FormItem className="min-w-0 flex-1">
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(event) => {
                        field.onChange(event)
                        handlePhoneChange()
                      }}
                      inputMode="tel"
                      autoComplete="tel"
                      aria-label={`Telefone ${index + 1}`}
                      placeholder="(11) 98877-1020"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Remover telefone ${index + 1}`}
              disabled={phones.fields.length === 1}
              onClick={() => handleRemovePhone(index)}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          disabled={phones.fields.length >= PANEL_BARBERSHOP_MAX_PHONES}
          onClick={() => phones.append({ value: "" }, { shouldFocus: true })}
        >
          <PlusIcon aria-hidden="true" />
          Adicionar telefone
        </Button>
        <p className="text-muted-foreground text-xs">
          De 1 a 5 telefones. Use DDD.
        </p>
        {phonesRootMessage && (
          <p role="alert" className="text-destructive text-xs">
            {phonesRootMessage}
          </p>
        )}
      </fieldset>
    </div>
  )
}

export default PanelBarbershopDataFields
