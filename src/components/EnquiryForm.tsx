"use client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { sendEnquiry, type FormState } from "@/app/contact/actions";
import { LOOK_KEYS, looks, optionOf, parseLook } from "@/content/looks";
import { form, projects, studio } from "@/content/site";
import { whatsappLink } from "@/lib/contact";
import { check, type Field } from "@/lib/enquiry";

/** The look chosen in the material studio, read from the link. On its own so the rest of the form is ready at once. */
function ChosenLook() {
  const params = useSearchParams(), look = parseLook((k) => params.get(k));
  if (!look) return null;
  return (
    <div className="look">
      <p className="font-medium">Your look from the material studio</p>
      <ul>
        {LOOK_KEYS.map((k) => {
          const o = optionOf(k, look[k])!;
          return <li key={k}><span className="chip" style={{ backgroundColor: o.colour, backgroundImage: o.image && `url(${o.image})` }} /><span>{looks[k].label}<br /><strong>{o.name}</strong></span><input type="hidden" name={k} value={o.id} /></li>;
        })}
      </ul>
    </div>
  );
}

type Errors = Partial<Record<Field, string>>;
/** Always takes up one line, so an appearing message never moves the button someone is about to press. */
const ErrorText = ({ name, text }: { name: string; text?: string }) => <p id={`${name}-error`} className="error">{text}</p>;

function Choices({ legend, name, options, type = "radio", picked, error, optional, onPick }: { legend: string; name: string; options: string[]; type?: "radio" | "checkbox"; picked: string[]; error?: string; optional?: boolean; onPick?: (v: string) => void }) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend>{legend}{optional && <span className="optional"> (optional)</span>}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="pill"><input type={type} name={name} value={o} defaultChecked={picked.includes(o)} data-invalid={error ? true : undefined} onChange={() => onPick?.(o)} /><span>{o}</span></label>
        ))}
      </div>
      {!optional && <ErrorText name={name} text={error} />}
    </fieldset>
  );
}

/** The room beside the form. It follows the kind of home someone picks. */
function Pictures({ type }: { type: string }) {
  const [all, setAll] = useState(false);
  // the first picture loads with the page, the others once it is idle, so changing between them is instant
  useEffect(() => {
    const id = window.setTimeout(() => setAll(true), 1200);
    return () => clearTimeout(id);
  }, []);
  const rooms = form.propertyTypes.map((t) => ({ t, p: projects.find((p) => p.slug === form.pictures[t]) ?? projects[0] }));
  const now = rooms.find((r) => r.t === type)!;
  return (
    <div className="book-picture">
      {rooms.map(({ t, p }) => {
        const first = t === form.propertyTypes[0], on = t === type, image = p.images.main;
        return (first || on || all) && <Image key={t} quality={85} src={image.src} alt={on ? image.alt : ""} aria-hidden={!on} data-on={on} width={image.width} height={image.height} sizes="(min-width: 64rem) 90vw, 100vw" preload={first} fetchPriority={first ? "high" : undefined} />;
      })}
      <p>{now.p.title}, concept project</p>
    </div>
  );
}

const STEPS: { title: string; fields: Field[] }[] = [
  { title: "What are we working on?", fields: ["propertyType"] },
  { title: "What would you change?", fields: ["message", "budget"] },
  { title: "Where can we call you?", fields: ["name", "phone"] },
];
const LAST = STEPS.length - 1;
const unfinished = (s: FormState) => (s.status === "invalid" ? Math.max(0, STEPS.findIndex((x) => x.fields.some((k) => s.errors?.[k]))) : 0);
/** Blank out messages for every step after this one, since nobody has seen those questions yet. */
const quietAfter = (step: number): Errors => Object.fromEntries(STEPS.slice(step + 1).flatMap((s) => s.fields).map((k) => [k, undefined]));

export function EnquiryForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendEnquiry, { status: "idle" });
  // what the browser has checked since the last answer from the server
  const [live, setLive] = useState<{ from: FormState; errors: Errors }>({ from: state, errors: {} });
  const errors: Errors = live.from === state ? { ...state.errors, ...live.errors } : { ...state.errors };
  const [step, setStep] = useState(() => unfinished(state));
  const [type, setType] = useState(state.values?.propertyType || form.propertyTypes[0]);
  const [peek, setPeek] = useState<string | null>(null);
  const result = useRef<HTMLDivElement>(null), formRef = useRef<HTMLFormElement>(null), moved = useRef(-Infinity);

  // A press on Next before the page is interactive goes to the server, which checks every step at once and
  // may reload the page. Either way, open the first unfinished step without errors for unseen questions.
  // (Without JavaScript all steps and all errors show, so the reloaded page starts with every error in place.)
  const [first] = useState(state);
  useEffect(() => {
    if (first.status !== "invalid") return;
    const id = window.setTimeout(() => setLive({ from: first, errors: quietAfter(0) }), 0);
    return () => clearTimeout(id);
  }, [first]);
  const [answered, setAnswered] = useState(state);
  if (state !== answered) {
    setAnswered(state);
    if (state.values?.propertyType && !state.errors?.propertyType) setType(state.values.propertyType);
    if (state.status === "invalid") {
      setStep(unfinished(state));
      setLive({ from: state, errors: quietAfter(step) });
    }
  }

  const focusFirstError = () => formRef.current?.querySelector<HTMLElement>("[data-on=true] :is([aria-invalid=true], [data-invalid=true])")?.focus();
  useEffect(() => {
    if (state.status === "sent" || state.status === "unsent") result.current?.focus();
  }, [state]);

  const go = (to: number, then?: () => void) => {
    setStep(to);
    moved.current = performance.now();
    requestAnimationFrame(() => {
      const head = formRef.current?.querySelector<HTMLElement>("[data-on=true] h2");
      head?.focus({ preventScroll: true });
      if (head && head.getBoundingClientRect().top < 72) formRef.current?.scrollIntoView();
      then?.();
    });
  };
  const mark = (found: Errors) => setLive((l) => ({ from: state, errors: { ...(l.from === state ? l.errors : {}), ...found } }));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // the second half of a double click on Next is not an answer to the next step
    if (performance.now() - moved.current < 400) return;
    const data = new FormData(e.currentTarget);
    const upTo = STEPS.slice(0, step + 1).flatMap((s) => s.fields);
    const found = Object.fromEntries(upTo.map((k) => [k, check(k, String(data.get(k) ?? ""))])) as Errors;
    mark(found);
    if (!found.propertyType) setType(String(data.get("propertyType")));
    const wrong = STEPS.findIndex((s) => s.fields.some((k) => found[k]));
    if (wrong >= 0) return wrong === step ? void requestAnimationFrame(focusFirstError) : go(wrong, focusFirstError);
    if (step < LAST) return go(step + 1);
    startTransition(() => action(data));
  };

  const v = state.values ?? {};
  const field = (name: "name" | "phone" | "message") => ({
    id: name, name, defaultValue: v[name] ?? "", required: true,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    // check once a person leaves a field, then clear the error as soon as it is right
    onBlur: (e: { target: { value: string } }) => { if (e.target.value) mark({ [name]: check(name, e.target.value) }); },
    onChange: (e: { target: { value: string } }) => { if (errors[name]) mark({ [name]: check(name, e.target.value) }); },
  });
  const summary = [
    `Hello ${studio.name}, this is ${v.name}.`, `${v.propertyType}, budget ${v.budget}.`, v.rooms && `Rooms: ${v.rooms}.`, v.message,
    v.callTime && `Best time to call: ${v.callTime}.`, v.look && `My look: ${v.look}.`,
  ].filter(Boolean).join("\n");
  const heading = (i: number) => <h2 id={`step-${i}`} tabIndex={-1} className="display">{STEPS[i].title}</h2>;

  return (
    <div className="book">
      <Pictures type={peek ?? type} />
      <div className="book-panel">
        {state.status === "sent" ? (
          <div ref={result} tabIndex={-1} className="form-result">
            <h2 className="display text-4xl md:text-5xl">Thank you{v.name ? `, ${v.name.split(" ")[0]}` : ""}. Your message is with us.</h2>
            <p className="mt-4 max-w-[44ch] text-lg">We will call you to fix a time for the first visit. Studio hours are {studio.hours.label}.</p>
          </div>
        ) : (
          <form ref={formRef} action={action} onSubmit={submit} noValidate className="enquiry" aria-label="Book a consultation">
            {/* without JavaScript every step shows at once, with one send button */}
            <noscript><style>{".enquiry .step[data-on=false]{display:block}.enquiry .send[data-on=false]{display:inline}.enquiry .onward,.enquiry .steps{display:none}"}</style></noscript>
            {state.status === "unsent" && (
              <div ref={result} tabIndex={-1} className="form-result">
                <h2 className="display text-3xl">Your message has not been sent.</h2>
                <p className="mt-3 max-w-[48ch]">Something on our side is not connected. Your answers are still here, and you can send them in one tap instead:</p>
                <p className="mt-5 flex flex-wrap gap-3">
                  <a className="btn" href={whatsappLink(summary)}>Send on WhatsApp</a>
                  <a className="btn btn-line" href={`mailto:${studio.email}?subject=${encodeURIComponent("Consultation enquiry")}&body=${encodeURIComponent(summary)}`}>Send by email</a>
                </p>
              </div>
            )}
            <Suspense fallback={null}><ChosenLook /></Suspense>

            <section className="step" data-on={step === 0} aria-labelledby="step-0">
              {heading(0)}
              <fieldset className="homes" aria-labelledby="step-0" aria-describedby={errors.propertyType ? "propertyType-error" : undefined} onPointerLeave={() => setPeek(null)}>
                {form.propertyTypes.map((o) => (
                  <label key={o} onPointerEnter={(e) => { if (e.pointerType === "mouse") setPeek(o); }}>
                    <input type="radio" name="propertyType" value={o} defaultChecked={v.propertyType === o} data-invalid={errors.propertyType ? true : undefined} onChange={() => { setType(o); setPeek(null); mark({ propertyType: undefined }); }} />
                    <span className="display">{o}</span>
                  </label>
                ))}
              </fieldset>
              <ErrorText name="propertyType" text={errors.propertyType} />
            </section>

            <section className="step" data-on={step === 1} aria-labelledby="step-1">
              {heading(1)}
              <div>
                <label htmlFor="message">Tell us in your own words</label>
                <textarea {...field("message")} rows={3} maxLength={2000} placeholder="The kitchen is dark, and there is nowhere to sit while someone cooks." />
                <ErrorText name="message" text={errors.message} />
              </div>
              <Choices legend="Which rooms?" name="rooms" type="checkbox" options={form.rooms} picked={v.rooms?.split(", ") ?? []} optional />
              <Choices legend="Budget range" name="budget" options={form.budgets} picked={[v.budget]} error={errors.budget} onPick={() => mark({ budget: undefined })} />
            </section>

            <section className="step" data-on={step === 2} aria-labelledby="step-2">
              {heading(2)}
              <div><label htmlFor="name">Name</label><input {...field("name")} type="text" autoComplete="name" /><ErrorText name="name" text={errors.name} /></div>
              <div><label htmlFor="phone">Phone</label><input {...field("phone")} type="tel" autoComplete="tel" inputMode="tel" placeholder="98765 43210" /><ErrorText name="phone" text={errors.phone} /></div>
              <Choices legend="Best time to call" name="callTime" options={form.callTimes} picked={[v.callTime]} optional />
              <p className="text-ink-soft">We use these details only to reply to you.</p>
            </section>

            <div className="trap" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
            <div className="submit">
              <button className="btn btn-large" disabled={pending}>
                <span className="onward" data-on={step < LAST}>Next</span>
                <span className="send" data-on={step === LAST}>{pending ? "Sending" : "Request a consultation"}</span>
              </button>
              {step > 0 && <button type="button" className="link tap" onClick={() => go(step - 1)}>Back</button>}
              <p className="steps">Step {step + 1} of {STEPS.length}</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
