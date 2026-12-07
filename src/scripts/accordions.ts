let accordionCount = 0;

export class Accordions {
  private boxes: HTMLElement[];

  constructor() {
    this.boxes = Array.from(
      document.querySelectorAll<HTMLElement>(".accordion-box")
    );
    this.boxes.forEach((box) => this.setup(box));
  }

  private setup(box: HTMLElement) {
    const heading = box.querySelector("h3");
    if (!heading) return;

    accordionCount += 1;
    const triggerId = `engrid-accordion-${accordionCount}-trigger`;
    const contentId = `engrid-accordion-${accordionCount}-content`;

    const trigger = document.createElement("button");
    trigger.setAttribute("type", "button");
    trigger.setAttribute("id", triggerId);
    trigger.setAttribute("aria-controls", contentId);
    trigger.className = "accordion-trigger";

    const indicator = document.createElement("span");
    indicator.className = "accordion-indicator";
    indicator.setAttribute("aria-hidden", "true");

    const title = document.createElement("span");
    title.className = "accordion-title";
    while (heading.firstChild) {
      title.appendChild(heading.firstChild);
    }

    trigger.appendChild(indicator);
    trigger.appendChild(title);
    heading.appendChild(trigger);

    const content = document.createElement("div");
    content.className = "accordion-content";
    content.setAttribute("id", contentId);
    content.setAttribute("role", "region");
    content.setAttribute("aria-labelledby", triggerId);

    const inner = document.createElement("div");
    inner.className = "accordion-content-inner";
    while (heading.nextSibling) {
      inner.appendChild(heading.nextSibling);
    }
    content.appendChild(inner);
    box.appendChild(content);

    trigger.addEventListener("click", () => {
      const expanded = trigger.getAttribute("aria-expanded") === "true";
      this.setExpanded(box, trigger, content, !expanded);
    });

    this.setExpanded(box, trigger, content, false);
    box.classList.add("accordion-box--ready");
  }

  private setExpanded(
    box: HTMLElement,
    trigger: HTMLButtonElement,
    content: HTMLElement,
    expanded: boolean
  ) {
    trigger.setAttribute("aria-expanded", String(expanded));
    content.setAttribute("aria-hidden", String(!expanded));

    if (expanded) {
      box.classList.add("accordion-box--expanded");
      content.removeAttribute("inert");
    } else {
      box.classList.remove("accordion-box--expanded");
      content.setAttribute("inert", "");
    }
  }
}
