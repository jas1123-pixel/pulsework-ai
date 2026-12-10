import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import Login from "./Login";
import { apiRequest, saveSession } from "@/data/api";
import { reconnectSocket } from "@/data/socket";

jest.mock("@/data/api", () => ({
  apiRequest: jest.fn(),
  saveSession: jest.fn(),
}));

jest.mock("@/data/socket", () => ({
  reconnectSocket: jest.fn(),
}));

function renderLogin() {
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Login", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    saveSession.mockReset();
    reconnectSocket.mockReset();
  });

  test("validates email and password before submitting", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
    expect(screen.getByText("Password must be at least 6 characters")).toBeTruthy();
    expect(apiRequest).not.toHaveBeenCalled();
  });

  test("logs in, saves the session, reconnects the socket, and navigates to dashboard", async () => {
    const user = userEvent.setup();
    const session = { user: { id: "user-1", email: "person@example.com" } };
    apiRequest.mockResolvedValue(session);
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith("/auth/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ email: "person@example.com", password: "password123" }),
    });
    expect(saveSession).toHaveBeenCalledWith(session);
    expect(reconnectSocket).toHaveBeenCalledTimes(1);
  });

  test("shows the API error when login fails", async () => {
    const user = userEvent.setup();
    apiRequest.mockRejectedValue(new Error("Invalid email or password"));
    renderLogin();

    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Invalid email or password");
    expect(saveSession).not.toHaveBeenCalled();
    expect(reconnectSocket).not.toHaveBeenCalled();
  });
});
