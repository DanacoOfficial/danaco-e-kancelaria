# Weryfikacja pomiarow kontrastu podanych w tece — algorytm WCAG 2.1
def lin(c):
    c/=255
    return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def L(h):
    h=h.lstrip('#'); r,g,b=(int(h[i:i+2],16) for i in (0,2,4))
    return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def k(a,b):
    la,lb=L(a),L(b); hi,lo=max(la,lb),min(la,lb)
    return (hi+0.05)/(lo+0.05)

T={'krem':'#F3F1EB','biel':'#FFFFFF','pow2':'#F8F7F3','atrament':'#0C1F14',
   'zielen700':'#1A4D2E','zielen600':'#2D6B48','zielen500':'#3D8B66','zielen400':'#4FA87D',
   'zloto':'#AE8A38','zlotoC':'#8C6F2D','zlotoT':'#6E5724','blad':'#C4392A','tekst2':'#4A5C52','tekst3':'#5F7168'}

pary=[('tekst podstawowy / krem','atrament','krem',4.5),
      ('tekst uzupelniajacy / krem','tekst2','krem',4.5),
      ('etykiety / krem','tekst3','krem',4.5),
      ('zielen600 / krem','zielen600','krem',4.5),
      ('zielen500 / biel','zielen500','biel',4.5),
      ('ZLOTO / krem  (stan dzisiejszy)','zloto','krem',4.5),
      ('zloto ciemne / krem','zlotoC','krem',4.5),
      ('ZLOTO-TEKST 800 / krem  (naprawa)','zlotoT','krem',4.5),
      ('biel / zloto','biel','zloto',4.5),
      ('biel / zloto ciemne (przycisk)','biel','zlotoC',4.5),
      ('krem / atrament (hero)','krem','atrament',4.5),
      ('zloto / atrament (znak)','zloto','atrament',3.0),
      ('zielen400 / atrament (logotyp)','zielen400','atrament',3.0),
      ('blad / biel','blad','biel',4.5),
      # propozycja trybu ciemnego z tablicy „Tryb ciemny — rozstrzygnięcie pozycji 3”
      ('krem / powierzchnia ciemna #14261B','krem','#14261B',4.5),
      ('zloto jasne #C49E4A / #14261B','#C49E4A','#14261B',4.5),
      ('zloto jasne #C49E4A / atrament','#C49E4A','atrament',4.5),
      ('zielen400 / #14261B','zielen400','#14261B',3.0)]
print(f"{'para':46}{'kontrast':>9}  {'prog':>5}  ocena")
print('-'*78)
zle=0
for n,a,b,p in pary:
    ha=T.get(a,a); hb=T.get(b,b); v=k(ha,hb)
    ok = v>=p
    if not ok and 'stan dzisiejszy' not in n: zle+=1
    print(f"{n:46}{v:9.2f}  {p:5.1f}  {'spelnia' if ok else 'NIE SPELNIA'}")
print('-'*78)
print('niezgodnosci poza pozycja znana z rejestru:', zle)
