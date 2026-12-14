import { ENGrid } from "@4site/engrid-scripts";

export class EcardLabels {
  constructor() {
    if (ENGrid.getPageType() !== "ECARD") return;

    document
      .querySelectorAll<HTMLElement>(".en__ecarditems__thumb")
      .forEach((thumb) => this.addLabel(thumb));
  }

  private addLabel(thumb: HTMLElement) {
    const image = thumb.querySelector<HTMLImageElement>("img");
    if (!image) return;

    const text = this.getLabelText(image);
    if (!text || thumb.querySelector(".engrid-ecard-label")) return;

    const label = document.createElement("span");
    label.className = "engrid-ecard-label";
    label.textContent = text;
    thumb.appendChild(label);
  }

  private getLabelText(image: HTMLImageElement): string | null {
    let filename: string;
    try {
      const url = new URL(image.src, document.baseURI);
      filename = url.pathname.substring(url.pathname.lastIndexOf("/") + 1);
    } catch {
      return null;
    }

    const match = filename.match(/^ecard_(.+)_thumb\.[^.]+$/i);
    if (!match) return null;

    return match[1]
      .split("_")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }
}
