import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui/Button";
import { analytics } from "../analytics/analytics";
import titleImage from "../../assets/entry/idle-arcade-title.webp";
import backgroundImage from "../../assets/entry/arcade-background.webp";

type OnboardingModalProps = {
  onClose: () => void;
  returnFocusRef: RefObject<HTMLHeadingElement | null>;
};

const STEPS = ["welcome", "darts", "progression"] as const;
type Step = (typeof STEPS)[number];

export function OnboardingModal({ onClose, returnFocusRef }: OnboardingModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [titleUnavailable, setTitleUnavailable] = useState(false);
  const [backgroundUnavailable, setBackgroundUnavailable] = useState(false);
  const step = STEPS[stepIndex] ?? STEPS[0];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === STEPS.length - 1;
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const heading = returnFocusRef.current;
    dialog?.showModal();

    return () => {
      dialog?.close();
      if (heading?.isConnected) heading.focus();
    };
  }, [returnFocusRef]);

  useEffect(() => {
    titleRef.current?.focus();
  }, [stepIndex]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        analytics.onboarding("skipped", step);
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose, step]);

  function skip() {
    analytics.onboarding("skipped", step);
    onClose();
  }

  function advance() {
    if (isLastStep) {
      analytics.onboarding("completed", step);
      onClose();
    } else setStepIndex(stepIndex + 1);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        skip();
      }}
      onClose={(event) => {
        // Strict Mode can reopen the dialog before a cleanup close event arrives.
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-xl rounded-[1.75rem] bg-linear-to-br from-cyan-300 via-blue-500 to-violet-500 p-0.5 shadow-[0_0_1.25rem_#21c8ff3b,0_1rem_3rem_#02051a99] backdrop:bg-[#030519]/75 max-sm:rounded-3xl"
    >
      <div className="relative isolate flex max-h-[calc(100dvh-1rem-4px)] flex-col overflow-hidden rounded-[calc(1.75rem-2px)] bg-linear-to-br from-[#171a3b] to-[#10132e] text-violet-50 max-sm:rounded-[calc(1.5rem-2px)]">
        {!backgroundUnavailable && (
          <img
            src={backgroundImage}
            alt=""
            className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center"
            onError={() => setBackgroundUnavailable(true)}
          />
        )}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-[#10132e]/80 via-[#10132e]/90 to-[#10132e]/95" />

        <header className="flex items-center gap-3 border-b border-cyan-300/20 py-2 pr-2 pl-5">
          <p className="text-sm font-bold tracking-widest text-cyan-200 uppercase">
            {t("onboarding.header")}
          </p>
          <p className="text-sm text-violet-200/80">
            {t("onboarding.step", { current: stepIndex + 1, total: STEPS.length })}
          </p>
          <button
            type="button"
            aria-label={t("onboarding.close")}
            onClick={skip}
            className="ml-auto grid size-11 cursor-pointer place-items-center rounded-xl border-2 border-rose-300/60 bg-rose-500/15 text-rose-100 hover:bg-rose-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-100"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 stroke-current stroke-3">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-5 sm:px-8">
          <StepTracker current={stepIndex} />

          {isFirstStep ? (
            <div className="mt-4 flex flex-col items-center gap-3 text-center sm:mt-6 sm:gap-4">
              {!titleUnavailable && (
                <img
                  src={titleImage}
                  alt=""
                  width={1774}
                  height={887}
                  className="block h-auto w-full max-w-xs drop-shadow-[0_0.5rem_1.5rem_#030519a6] max-sm:max-w-44"
                  onError={() => setTitleUnavailable(true)}
                />
              )}
              <h2
                ref={titleRef}
                id={titleId}
                tabIndex={-1}
                className="text-2xl font-extrabold text-amber-300 drop-shadow-lg focus:outline-none sm:text-3xl"
              >
                {t("onboarding.steps.welcome.title")}
              </h2>
              <p
                id={descriptionId}
                className="leading-relaxed text-violet-100 max-sm:text-[0.9375rem] max-sm:leading-normal"
              >
                {t("onboarding.steps.welcome.description")}
              </p>
              <Button variant="arcade-primary" className="mt-2 min-w-48" onClick={advance}>
                {t("onboarding.letsGo")}
              </Button>
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-4">
              <h2
                ref={titleRef}
                id={titleId}
                tabIndex={-1}
                className="text-center text-2xl font-extrabold text-amber-300 focus:outline-none sm:text-3xl"
              >
                {t(`onboarding.steps.${step}.title`)}
              </h2>
              <p id={descriptionId} className="leading-relaxed text-violet-100">
                {t(`onboarding.steps.${step}.description`)}
              </p>
            </div>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-cyan-300/20 px-5 py-3 sm:px-8">
          {isFirstStep ? (
            <button
              type="button"
              onClick={skip}
              className="-ml-2 flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-2 font-semibold text-cyan-100 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-100"
            >
              <ChevronLeft />
              {t("onboarding.skip")}
            </button>
          ) : (
            <>
              <Button
                variant="arcade-secondary"
                className="flex items-center gap-1 px-3!"
                onClick={() => setStepIndex(stepIndex - 1)}
              >
                <ChevronLeft />
                <span className="max-sm:sr-only">{t("onboarding.back")}</span>
              </Button>
              <Button variant="arcade-primary" className="ml-auto" onClick={advance}>
                {t(isLastStep ? "onboarding.startPlaying" : "onboarding.continue")}
              </Button>
            </>
          )}
        </footer>
      </div>
    </dialog>
  );
}

function StepTracker({ current }: { current: number }) {
  const { t } = useTranslation();

  return (
    <ol aria-label={t("onboarding.progress")} className="flex">
      {STEPS.map((step, index) => {
        const state = index < current ? "completed" : index === current ? "current" : "upcoming";
        return (
          <li
            key={step}
            aria-current={state === "current" ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center gap-1.5"
          >
            {index < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute top-4 right-[calc(-50%+1.5rem)] left-[calc(50%+1.5rem)] border-t-2 ${
                  state === "completed" ? "border-cyan-300" : "border-dashed border-violet-300/40"
                }`}
              />
            )}
            <StepMarker step={step} index={index} state={state} />
            <span
              className={`text-center text-xs sm:text-sm ${
                state === "current"
                  ? "font-bold text-white underline decoration-cyan-300 decoration-2 underline-offset-4"
                  : state === "completed"
                    ? "text-cyan-100"
                    : "text-violet-200/70"
              }`}
            >
              {t(`onboarding.steps.${step}.label`)}
              {state === "completed" && (
                <span className="sr-only">, {t("onboarding.completed")}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function StepMarker({
  step,
  index,
  state,
}: {
  step: Step;
  index: number;
  state: "completed" | "current" | "upcoming";
}) {
  const shape =
    state === "completed"
      ? "border-cyan-300 bg-cyan-300 text-[#10132e]"
      : state === "current"
        ? "border-cyan-300 bg-blue-600 text-white shadow-[0_0_0_4px_#22d3ee40,0_0_14px_#22d3ee80]"
        : "border-dashed border-violet-300/50 text-violet-200/70";

  return (
    <span
      aria-hidden="true"
      className={`grid size-8 place-items-center rounded-full border-2 text-sm font-bold ${shape}`}
    >
      {state === "completed" ? (
        <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-3">
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : step === STEPS[STEPS.length - 1] ? (
        <svg viewBox="0 0 24 24" className="size-4 fill-current">
          <path d="M5 3h2v18H5zM8 4h11l-2.5 4L19 12H8z" />
        </svg>
      ) : (
        index + 1
      )}
    </span>
  );
}

function ChevronLeft() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5 fill-none stroke-current stroke-3"
    >
      <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
