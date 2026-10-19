// Ten sam wzorzec adresu e-mail co w kreatorze zgłoszenia (app/zgloszenie/Kreator.tsx).
export const WZORZEC_EMAIL = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/;

export function czyPoprawnyEmail(email: string): boolean {
  return WZORZEC_EMAIL.test(email) && email.length <= 254;
}
