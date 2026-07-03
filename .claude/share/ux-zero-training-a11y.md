# UX Zero-Training And Accessibility

Beauty Care UX must be self-explanatory for first-time salon staff and customers. The default UI language is Vietnamese.

## Core UX Rules

- zero-training means users should understand the next action without training or documentation.
- Use short, clear Vietnamese labels.
- Use verbs for button labels, for example `Lưu`, `Xác nhận`, `Dời lịch`, `Kết thúc ca làm`.
- Keep forms short and split complex tasks into steps.
- Use sensible defaults so users only change what is necessary.
- Make primary actions visually obvious and large enough for touch.
- Avoid dense jargon in user-facing copy.
- Do not expose internal enum names in UI unless the docs explicitly use them as UI labels.

## Writing Rules

- Error messages should be friendly, concrete, and actionable.
- Error messages should be at most two lines where possible.
- Button labels should generally be five words or fewer.
- Do not blame the user.
- Prefer `Có lỗi xảy ra. Vui lòng thử lại.` over technical failures like `Error 500`.
- Permission errors should explain unavailability, for example `Chức năng không khả dụng cho vai trò của bạn`.
- Validation errors should appear inline near the field.

## Form Rules

- Every input needs a visible label.
- Required fields need a clear indicator.
- Place validation near the field and preserve entered values after errors.
- Use placeholders as examples, not as the only label.
- Keep staff/customer flows separate when account context matters.
- Disable impossible actions and explain why with hint/tooltip when needed.

## Touch And Layout

- Touch target minimum: 44x44pt on iOS, 48x48dp on Android.
- Primary buttons should be at least 56pt high where the design is touch-first.
- Secondary buttons should be at least 48pt high.
- Keep at least 8pt spacing between touch targets.
- Text must not overlap or be clipped on mobile or desktop.
- Avoid long unbroken labels inside small controls.

## Accessibility Checklist

- Text contrast at least 4.5:1 for normal text.
- Large text contrast at least 3:1.
- Non-text UI/icon contrast at least 3:1.
- Do not communicate state by color alone.
- Provide visible focus indicators.
- Preserve logical tab order.
- Support Enter to submit forms and Escape to close dialogs.
- Trap focus in modals/dialogs.
- Connect labels to inputs with `for`/`id` or accessible equivalents.
- Provide useful alt text for meaningful images.
- Use `aria-live` for dynamic counters, timers, toast messages, and total updates when screen readers need the change.
- Use `role="alert"` for urgent validation or toast errors.
- Respect `prefers-reduced-motion`.

## Domain UX Expectations

- Business App should feel operational, direct, and efficient.
- Receptionist workflows need fast scanning, large actions, and low typing.
- Technician workflows need simple status/action screens.
- Owner/Manager workflows can show denser management data but still need clear hierarchy.
- Customer/Client App should be simple, trust-building, and clear about booking/payment state.
- Payment screens must show totals clearly and format money consistently.

## Final UX Review

Before final response for UI work, verify:

- Vietnamese copy is present and clear.
- The main action is obvious.
- The user can recover from errors.
- Keyboard and screen reader basics are covered.
- Touch targets are large enough.
- No text overlaps or gets clipped.
- The flow does not require training text to be usable.
