import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { initializeTheme, ThemeToggle } from "../src/app/portal/theme";
import { LocalDocumentPreview } from "../src/app/portal/DocumentPreview";
import { SuggestionInput } from "../src/app/portal/SuggestionInput";
import { useState } from "react";

it("persists an explicit theme choice and restores it on initialization", async () => {
  localStorage.setItem("healthguard-theme", "dark");
  initializeTheme();
  const view = render(<ThemeToggle />);
  expect(screen.getByRole("button", { name: "Mode gelap" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await userEvent.click(screen.getByRole("button", { name: "Mode gelap" }));
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(localStorage.getItem("healthguard-theme")).toBe("light");
  view.unmount();
  initializeTheme();
  expect(document.documentElement.dataset.theme).toBe("light");
});

it("responds to theme changes from another tab", () => {
  render(<ThemeToggle />);
  act(() => {
    localStorage.setItem("healthguard-theme", "dark");
    window.dispatchEvent(
      new StorageEvent("storage", { key: "healthguard-theme" }),
    );
  });
  expect(screen.getByRole("button", { name: "Mode gelap" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("previews selected images and PDFs without uploading and revokes URLs when files change", async () => {
  const image = new File(["image"], "receipt.png", { type: "image/png" });
  const pdf = new File(["pdf"], "receipt.pdf", { type: "application/pdf" });
  const view = render(<LocalDocumentPreview file={image} />);
  expect(
    await screen.findByRole("img", { name: "receipt.png" }),
  ).toHaveAttribute("src", "blob:test-preview");
  view.rerender(<LocalDocumentPreview file={pdf} />);
  expect(await screen.findByTitle("Pratinjau receipt.pdf")).toHaveAttribute(
    "src",
    "blob:test-preview",
  );
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  view.unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
});

it("filters hospitals and supports mouse, keyboard and manual entries", async () => {
  function Example() {
    const [value, setValue] = useState("");
    return (
      <SuggestionInput
        aria-label="Rumah sakit"
        options={["RS Harapan", "Klinik Sehat", "RS Sentosa"]}
        value={value}
        onValueChange={setValue}
      />
    );
  }
  render(<Example />);
  const input = screen.getByRole("combobox", { name: "Rumah sakit" });
  await userEvent.type(input, "se");
  expect(screen.getAllByRole("option")).toHaveLength(2);
  await userEvent.click(screen.getByRole("option", { name: "Klinik Sehat" }));
  expect(input).toHaveValue("Klinik Sehat");
  await userEvent.clear(input);
  await userEvent.type(input, "har");
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(input).toHaveValue("RS Harapan");
  await userEvent.clear(input);
  await userEvent.type(input, "Rumah sakit lain");
  await waitFor(() =>
    expect(screen.queryByRole("option")).not.toBeInTheDocument(),
  );
  await userEvent.keyboard("{Escape}");
  expect(input).toHaveValue("Rumah sakit lain");
  expect(input).toHaveAttribute("aria-expanded", "false");
});
