import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/admin/login-form";

type FormState = { errors?: Record<string, string[] | undefined> } | null;

const mocks = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock("@/actions/auth", () => ({ login: mocks.login }));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.login.mockResolvedValue(null);
});

describe("LoginForm", () => {
  it("renders labelled email and password fields and a sign-in button", () => {
    render(<LoginForm />);

    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("shows field and form errors with accessible descriptions", async () => {
    mocks.login.mockResolvedValue({
      errors: {
        email: ["Enter a valid email address"],
        form: ["Invalid email or password."],
      },
    });
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const email = await screen.findByLabelText("Email");
    const fieldError = await screen.findByText("Enter a valid email address");
    expect(fieldError).toHaveAttribute("id", "email-error");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email.getAttribute("aria-describedby")).toContain("email-error");
    expect(email.getAttribute("aria-describedby")).toContain("form-error");

    const formError = screen.getByRole("alert");
    expect(formError).toHaveAttribute("id", "form-error");
    expect(formError).toHaveTextContent("Invalid email or password.");
  });

  it("shows a disabled pending state while signing in", async () => {
    let finishLogin: (state: FormState) => void = () => undefined;
    mocks.login.mockImplementation(
      () => new Promise<FormState>((resolve) => { finishLogin = resolve; }),
    );
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("button", { name: "Signing in..." })).toBeDisabled();

    finishLogin(null);
    await waitFor(() => expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled());
  });
});
