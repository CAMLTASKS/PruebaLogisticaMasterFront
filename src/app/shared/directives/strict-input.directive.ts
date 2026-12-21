import { Directive, ElementRef, HostListener, inject, input } from '@angular/core';
import { INPUT_PATTERNS, StrictInputMode } from '../../core/constants/validation.constants';

const ALLOWED_CONTROL_KEYS = new Set<string>([
  'Backspace',
  'Delete',
  'Tab',
  'Escape',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End'
]);

/**
 * Directiva unificada de control estricto de teclado, pegado y arrastre.
 * Impide el ingreso de caracteres o formatos no permitidos según el modo configurado.
 */
@Directive({
  selector: '[appStrictInput]',
  standalone: true
})
export class StrictInputDirective {
  private readonly elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);

  /** Modo de restricción aplicado al campo de texto. */
  readonly mode = input.required<StrictInputMode>({ alias: 'appStrictInput' });

  /** Bloquea teclas cuyo carácter resultante incumpla el patrón permitido. */
  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || ALLOWED_CONTROL_KEYS.has(event.key)) {
      return;
    }

    if (event.key.length !== 1) {
      return;
    }

    if (!this.esCaracterPermitido(event.key)) {
      event.preventDefault();
      return;
    }

    if (this.mode() === 'decimal') {
      const candidato = this.simularInsercion(event.key);
      if (!INPUT_PATTERNS.decimal.test(candidato)) {
        event.preventDefault();
      }
    }
  }

  /** Filtra el contenido pegado para eliminar caracteres o formatos inválidos. */
  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    const texto = event.clipboardData?.getData('text') ?? '';
    const candidato = this.simularInsercion(texto);
    const filtrado = this.filtrarTexto(candidato);
    if (texto !== this.filtrarTexto(texto) || candidato !== filtrado) {
      event.preventDefault();
      const inputEl = this.elementRef.nativeElement;
      inputEl.value = filtrado;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  /** Impide arrastrar y soltar texto no validado en el campo. */
  @HostListener('drop', ['$event'])
  onDrop(event: DragEvent): void {
    event.preventDefault();
  }

  /** Normaliza el valor si algún evento externo modificó el contenido del input. */
  @HostListener('input')
  onInput(): void {
    const inputEl = this.elementRef.nativeElement;
    const filtrado = this.filtrarTexto(inputEl.value);
    if (filtrado !== inputEl.value) {
      inputEl.value = filtrado;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  private esCaracterPermitido(caracter: string): boolean {
    switch (this.mode()) {
      case 'username':
        return INPUT_PATTERNS.usernameChar.test(caracter);
      case 'letters':
        return INPUT_PATTERNS.lettersChar.test(caracter);
      case 'numbers':
        return INPUT_PATTERNS.numbersChar.test(caracter);
      case 'alphanumeric':
        return INPUT_PATTERNS.alphanumericChar.test(caracter);
      case 'decimal':
        return INPUT_PATTERNS.decimalChar.test(caracter);
      case 'address':
        return INPUT_PATTERNS.addressChar.test(caracter);
    }
  }

  private filtrarTexto(texto: string): string {
    const limpio = Array.from(texto)
      .filter((ch) => this.esCaracterPermitido(ch))
      .join('');

    if (this.mode() === 'username') {
      return limpio.slice(0, 50);
    }

    if (this.mode() === 'decimal') {
      return this.normalizarDecimal(limpio);
    }

    return limpio;
  }

  private normalizarDecimal(texto: string): string {
    let separadorVisto = false;
    let decimales = 0;
    let resultado = '';

    for (const ch of texto) {
      if (ch === '.' || ch === ',') {
        if (!separadorVisto) {
          separadorVisto = true;
          resultado += ch;
        }
      } else if (!separadorVisto || decimales < 3) {
        if (separadorVisto) decimales++;
        resultado += ch;
      }
    }

    return resultado;
  }

  private simularInsercion(texto: string): string {
    const inputEl = this.elementRef.nativeElement;
    const inicio = inputEl.selectionStart ?? inputEl.value.length;
    const fin = inputEl.selectionEnd ?? inputEl.value.length;
    return inputEl.value.slice(0, inicio) + texto + inputEl.value.slice(fin);
  }
}
