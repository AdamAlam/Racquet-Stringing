"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon, Check, ChevronsUpDown, PlusCircle, Trash2 } from "lucide-react";

import { stringingRequestSchema, StringingRequestInput } from "@/lib/validations";
import { COMMON_STRINGS } from "@/lib/constants";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const DEFAULT_RACQUET = {
  racquet: "",
  bring_own_string: false,
  hybrid: false,
  string_name: "",
  mains_string: "",
  crosses_string: "",
  mains_tension: 52,
  crosses_tension: 50,
  stenciling: false,
};

type StringSlot = "single" | "mains" | "crosses";

export function RequestForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Tracks which racquet+slot combos show the free-text input instead of combobox
  const [customIds, setCustomIds] = useState<Record<StringSlot, Set<string>>>({
    single: new Set(),
    mains: new Set(),
    crosses: new Set(),
  });

  // Tracks which combobox popovers are open, keyed by `${itemId}-${slot}`
  const [openComboboxes, setOpenComboboxes] = useState<Set<string>>(new Set());

  const form = useForm<StringingRequestInput>({
    resolver: zodResolver(stringingRequestSchema),
    defaultValues: {
      customer_name: "",
      customer_email: "",
      customer_phone: "",
      expected_date: "",
      racquets: [DEFAULT_RACQUET],
      notes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "racquets",
  });

  function setCustom(slot: StringSlot, id: string, show: boolean) {
    setCustomIds((prev) => {
      const next = new Set(prev[slot]);
      if (show) next.add(id);
      else next.delete(id);
      return { ...prev, [slot]: next };
    });
  }

  function isCustom(slot: StringSlot, id: string) {
    return customIds[slot].has(id);
  }

  function setComboboxOpen(itemId: string, slot: StringSlot, open: boolean) {
    const key = `${itemId}-${slot}`;
    setOpenComboboxes((prev) => {
      const next = new Set(prev);
      if (open) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function isComboboxOpen(itemId: string, slot: StringSlot) {
    return openComboboxes.has(`${itemId}-${slot}`);
  }

  function StringSelect({
    itemId,
    slot,
    fieldName,
  }: {
    itemId: string;
    slot: StringSlot;
    fieldName:
      | `racquets.${number}.string_name`
      | `racquets.${number}.mains_string`
      | `racquets.${number}.crosses_string`;
  }) {
    const label =
      slot === "single" ? "String" : slot === "mains" ? "Mains String" : "Crosses String";

    return (
      <FormField
        control={form.control}
        name={fieldName}
        render={({ field }) => (
          <FormItem className="flex flex-col">
            <FormLabel>{label}</FormLabel>
            {!isCustom(slot, itemId) ? (
              <Popover
                open={isComboboxOpen(itemId, slot)}
                onOpenChange={(open) => setComboboxOpen(itemId, slot, open)}
              >
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      role="combobox"
                      data-testid={`string-combobox-${slot}`}
                      className={cn(
                        "w-full justify-between font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      <span className="truncate">
                        {field.value || `Search strings…`}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent
                  className="p-0"
                  style={{ width: "var(--radix-popover-trigger-width)" }}
                  align="start"
                >
                  <Command>
                    <CommandInput placeholder="Search strings…" />
                    <CommandList>
                      <CommandEmpty>No string found. Choose &quot;Other&quot; to enter manually.</CommandEmpty>
                      <CommandGroup>
                        {COMMON_STRINGS.map((s) => (
                          <CommandItem
                            key={s}
                            value={s}
                            onSelect={(selected) => {
                              // cmdk may lowercase — match against original list
                              const original = COMMON_STRINGS.find(
                                (str) => str.toLowerCase() === selected.toLowerCase()
                              );
                              if (!original || original === "Other") {
                                setCustom(slot, itemId, true);
                                field.onChange("");
                              } else {
                                field.onChange(original);
                              }
                              setComboboxOpen(itemId, slot, false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                field.value === s ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {s}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            ) : (
              <div className="flex gap-2">
                <FormControl>
                  <Input
                    placeholder="Enter string name…"
                    {...field}
                    value={field.value ?? ""}
                    autoFocus
                  />
                </FormControl>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCustom(slot, itemId, false);
                    field.onChange("");
                  }}
                >
                  Back
                </Button>
              </div>
            )}
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  async function onSubmit(values: StringingRequestInput) {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Submission failed");
      }

      router.push("/success");
    } catch (err) {
      form.setError("root", {
        message: err instanceof Error ? err.message : "Something went wrong. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">String My Racquet</CardTitle>
        <CardDescription>
          Fill out the form below and we&apos;ll get back to you to confirm your booking.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

            {/* Contact Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="customer_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Jane Smith" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customer_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="jane@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customer_phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input type="tel" placeholder="+1 555 000 0000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="expected_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Expected Ready Date</FormLabel>
                    <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={`w-full justify-start text-left font-normal ${
                              !field.value && "text-muted-foreground"
                            }`}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={selectedDate}
                          onSelect={(date) => {
                            setSelectedDate(date);
                            field.onChange(date ? format(date, "yyyy-MM-dd") : "");
                            setCalendarOpen(false);
                          }}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Racquet Jobs */}
            <div className="space-y-4">
              {fields.map((item, index) => {
                const isHybrid = form.watch(`racquets.${index}.hybrid`);

                return (
                  <div key={item.id} className="rounded-lg border bg-muted/30 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">
                        Racquet {fields.length > 1 ? index + 1 : ""}
                      </p>
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            remove(index);
                            setCustom("single", item.id, false);
                            setCustom("mains", item.id, false);
                            setCustom("crosses", item.id, false);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Remove
                        </Button>
                      )}
                    </div>

                    <FormField
                      control={form.control}
                      name={`racquets.${index}.racquet`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Racquet</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Babolat Pure Drive 2023" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Bring own string */}
                    <FormField
                      control={form.control}
                      name={`racquets.${index}.bring_own_string`}
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked) {
                                  form.setValue(`racquets.${index}.hybrid`, false);
                                  form.setValue(`racquets.${index}.string_name`, "");
                                  form.setValue(`racquets.${index}.mains_string`, "");
                                  form.setValue(`racquets.${index}.crosses_string`, "");
                                  setCustom("single", item.id, false);
                                  setCustom("mains", item.id, false);
                                  setCustom("crosses", item.id, false);
                                }
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer">
                            I&apos;m bringing my own string
                          </FormLabel>
                        </FormItem>
                      )}
                    />

                    {/* Hybrid toggle — hidden when BYO */}
                    {!form.watch(`racquets.${index}.bring_own_string`) && (
                      <FormField
                        control={form.control}
                        name={`racquets.${index}.hybrid`}
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={(checked) => {
                                  field.onChange(checked);
                                  if (checked) {
                                    form.setValue(`racquets.${index}.string_name`, "");
                                    setCustom("single", item.id, false);
                                  } else {
                                    form.setValue(`racquets.${index}.mains_string`, "");
                                    form.setValue(`racquets.${index}.crosses_string`, "");
                                    setCustom("mains", item.id, false);
                                    setCustom("crosses", item.id, false);
                                  }
                                }}
                              />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">
                              Hybrid stringing (different string for mains and crosses)
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    )}

                    {/* String selection — hidden when BYO */}
                    {!form.watch(`racquets.${index}.bring_own_string`) && (
                      <>
                        {!isHybrid ? (
                          <StringSelect
                            itemId={item.id}
                            slot="single"
                            fieldName={`racquets.${index}.string_name`}
                          />
                        ) : (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <StringSelect
                              itemId={item.id}
                              slot="mains"
                              fieldName={`racquets.${index}.mains_string`}
                            />
                            <StringSelect
                              itemId={item.id}
                              slot="crosses"
                              fieldName={`racquets.${index}.crosses_string`}
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* Tensions */}
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name={`racquets.${index}.mains_tension`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Mains Tension (lbs)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={30}
                                max={80}
                                step={0.1}
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`racquets.${index}.crosses_tension`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Crosses Tension (lbs)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={30}
                                max={80}
                                step={0.1}
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Stenciling */}
                    <FormField
                      control={form.control}
                      name={`racquets.${index}.stenciling`}
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer">
                            Add stenciling (logo ink on strings)
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                );
              })}

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => append(DEFAULT_RACQUET)}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Another Racquet
              </Button>
            </div>

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Additional Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any special requests or information..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.formState.errors.root && (
              <p className="text-sm text-destructive">
                {form.formState.errors.root.message}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
