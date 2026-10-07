"""
generatory_artefaktow.py — Danaco Core CRS

Generatory trzech artefaktów analitycznych Orchestratora w jednolitym
brandzie Danaco (Wariant B). Sekcje odwzorowują 1:1 wyjście silnika:
  • Mapa sprawy            — 14 sekcji (skrypty/generowanie_artefaktow.build_mapa_sprawy)
  • Karta kontrolna teczki — 6 sekcji  (build_karta_kontrolna + run_lista_kontrolna)
  • Analiza prawna         — struktury kontraktów agentów 2–6
Pismo procesowe (szablon_09) jest WYŁĄCZONE z tego stylu (format sądowy).

API: każdy generator przyjmuje (ctx: dict, sciezka). ctx zawiera klucze:
  meta {sygnatura, data_gen}, state, register, ledger, analiza
"""
from __future__ import annotations
import os
from docx import Document
from docx.shared import Pt, RGBColor, Inches, Mm
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# ── Stały język wizualny (Wariant B — Danaco) ───────────────────────
ACCENT="0F6E56"; ACCENT2="5F5E5A"; HEADER_FILL="0F6E56"; HEADER_TEXT="FFFFFF"
BAND="E1F0EB"; ALT="F7F8FA"; GRID="D8DCE3"; TEXT="222222"
OK="0F6E56"; BAD="C0392B"; WARN="B7791F"; FONT="Calibri"; CW_IN=6.27
LOGO=os.path.join(os.path.dirname(os.path.abspath(__file__)),"szablony_docx","assets","danaco_logo.png")

_PPR_AFTER_PBDR=['w:shd','w:tabs','w:suppressAutoHyphens','w:kinsoku','w:wordWrap','w:overflowPunct','w:topLinePunct','w:autoSpaceDE','w:autoSpaceDN','w:bidi','w:adjustRightInd','w:snapToGrid','w:spacing','w:ind','w:contextualSpacing','w:mirrorIndents','w:suppressOverlap','w:jc','w:textDirection','w:textAlignment','w:textboxTightWrap','w:outlineLvl','w:divId','w:cnfStyle','w:rPr','w:sectPr','w:pPrChange']
_TC_AFTER_BORDERS=['w:shd','w:noWrap','w:tcMar','w:textDirection','w:tcFit','w:vAlign','w:hideMark','w:cellIns','w:cellDel','w:cellMerge','w:tcPrChange']
_TC_AFTER_SHD=['w:noWrap','w:tcMar','w:textDirection','w:tcFit','w:vAlign','w:hideMark','w:cellIns','w:cellDel','w:cellMerge','w:tcPrChange']
_TBL_AFTER_LAYOUT=['w:tblCellMar','w:tblLook','w:tblCaption','w:tblDescription']
_TBL_AFTER_CELLMAR=['w:tblLook','w:tblCaption','w:tblDescription']
_RPR_AFTER_SPACING=['w:w','w:kern','w:position','w:sz','w:szCs','w:highlight','w:u','w:effect','w:bdr','w:shd','w:fitText','w:vertAlign','w:rtl','w:cs','w:em','w:lang','w:eastAsianLayout','w:specVanish','w:oMath']

def _zapisz_pdf(doc,sciezka_pdf):
    """Składa DOCX→PDF z ŁAGODNĄ DEGRADACJĄ — plugin pozostaje kompletny także
    poza środowiskiem HUB (host bez systemowego LibreOffice):
      1) LibreOffice headless — skład 1:1, poprawne numery stron (preferowany);
      2) fallback docx2pdf (MS Word — np. lokalnie na Windows);
      3) gdy brak OBU silników — zapisuje użyteczny DOCX i zwraca jego ścieżkę.
    Nigdy nie pada na braku silnika składu ani nie udaje wyniku ścieżką do
    nieistniejącego pliku. Zwraca ścieżkę faktycznie zapisanego artefaktu
    (.pdf przy udanym składzie, .docx przy degradacji).
    Override binarki: SOFFICE_CMD / LIBREOFFICE_CMD (gdy poza PATH)."""
    import tempfile, subprocess, shutil
    base=os.path.splitext(sciezka_pdf)[0]
    sciezka_pdf=base+".pdf"; sciezka_docx=base+".docx"
    outdir=os.path.dirname(os.path.abspath(sciezka_pdf)) or "."
    os.makedirs(outdir,exist_ok=True)
    # 1) LibreOffice headless (skład 1:1 — preferowany). Wykrywanie binarki:
    #    wspólny soffice_bin() z danaco-tools (skanuje też znane lokalizacje, np.
    #    LibreOffice na Windows poza PATH) — jedno źródło prawdy z tools_docx_na_pdf;
    #    fallback env+PATH, gdy danaco-tools niedostępne (czysty silnik standalone).
    try:
        import narzedzia as _nz
        binarka=_nz.soffice_bin()
    except Exception:
        binarka=(os.environ.get("SOFFICE_CMD") or os.environ.get("LIBREOFFICE_CMD")
                 or shutil.which("soffice") or shutil.which("libreoffice"))
    if binarka:
        tmp=tempfile.mkdtemp()
        try:
            tmp_docx=os.path.join(tmp,"artefakt.docx"); doc.save(tmp_docx)
            # środowisko soffice (bez AF_UNIX shim radzimy sobie zmienną HOME/profilem)
            env=os.environ.copy(); env["SAL_USE_VCLPLUGIN"]="svp"; env["HOME"]=tmp
            subprocess.run([binarka,"--headless","--convert-to","pdf","--outdir",tmp,tmp_docx,
                            f"-env:UserInstallation=file://{os.path.join(tmp,'profile')}"],
                           env=env,check=True,capture_output=True,timeout=180)
            produced=os.path.join(tmp,"artefakt.pdf")
            if os.path.exists(produced):
                shutil.move(produced,sciezka_pdf)
                return sciezka_pdf
        except (subprocess.SubprocessError,OSError):
            pass
        finally:
            shutil.rmtree(tmp,ignore_errors=True)
    # 2) fallback docx2pdf (MS Word) — najpierw utrwal DOCX w miejscu docelowym
    doc.save(sciezka_docx)
    try:
        from docx2pdf import convert as _docx2pdf
        _docx2pdf(sciezka_docx,sciezka_pdf)
        if os.path.exists(sciezka_pdf) and os.path.getsize(sciezka_pdf)>0:
            try: os.remove(sciezka_docx)
            except OSError: pass
            return sciezka_pdf
    except Exception:
        pass
    # 3) łagodna degradacja — użyteczny DOCX (bez składu PDF, układ nie 1:1)
    return sciezka_docx

def _shade(cell,hexc):
    tcPr=cell._tc.get_or_add_tcPr(); shd=OxmlElement("w:shd")
    shd.set(qn("w:val"),"clear"); shd.set(qn("w:color"),"auto"); shd.set(qn("w:fill"),hexc)
    tcPr.insert_element_before(shd,*_TC_AFTER_SHD)

def _cell_borders(cell,top=False,bottom=False,color=GRID,sz=4):
    tcPr=cell._tc.get_or_add_tcPr(); b=OxmlElement("w:tcBorders")
    for edge in ("top","left","bottom","right"):
        el=OxmlElement(f"w:{edge}")
        if (edge=="top" and top) or (edge=="bottom" and bottom):
            el.set(qn("w:val"),"single"); el.set(qn("w:sz"),str(sz)); el.set(qn("w:color"),color)
        else: el.set(qn("w:val"),"nil")
        b.append(el)
    tcPr.insert_element_before(b,*_TC_AFTER_BORDERS)

def _p_border(p,side,color,sz,space=4):
    pPr=p._p.get_or_add_pPr(); pbdr=pPr.find(qn("w:pBdr"))
    if pbdr is None: pbdr=OxmlElement("w:pBdr"); pPr.insert_element_before(pbdr,*_PPR_AFTER_PBDR)
    el=OxmlElement(f"w:{side}"); el.set(qn("w:val"),"single"); el.set(qn("w:sz"),str(sz)); el.set(qn("w:space"),str(space)); el.set(qn("w:color"),color)
    pbdr.append(el)

def _run(p,text,size=10,bold=False,italic=False,color=TEXT,font=FONT,spacing=None):
    r=p.add_run(text); r.font.name=font; r.font.size=Pt(size); r.font.bold=bold; r.font.italic=italic
    r.font.color.rgb=RGBColor.from_string(color)
    if spacing:
        rPr=r._r.get_or_add_rPr(); sp=OxmlElement("w:spacing"); sp.set(qn("w:val"),str(spacing))
        rPr.insert_element_before(sp,*_RPR_AFTER_SPACING)
    return r

def _field(p,kind,size=7.5,color=ACCENT2):
    r=p.add_run(); r.font.name=FONT; r.font.size=Pt(size); r.font.color.rgb=RGBColor.from_string(color)
    beg=OxmlElement("w:fldChar"); beg.set(qn("w:fldCharType"),"begin")
    ins=OxmlElement("w:instrText"); ins.set(qn("xml:space"),"preserve"); ins.text=f" {kind} "
    end=OxmlElement("w:fldChar"); end.set(qn("w:fldCharType"),"end")
    r._r.append(beg); r._r.append(ins); r._r.append(end)

def _cell_margins(table,top=40,bottom=40,left=90,right=90):
    tblPr=table._tbl.tblPr; mar=OxmlElement("w:tblCellMar")
    for edge,val in (("top",top),("left",left),("bottom",bottom),("right",right)):
        el=OxmlElement(f"w:{edge}"); el.set(qn("w:w"),str(val)); el.set(qn("w:type"),"dxa"); mar.append(el)
    tblPr.insert_element_before(mar,*_TBL_AFTER_CELLMAR)

def _fix_table(table,widths_in):
    table.autofit=False; tblPr=table._tbl.tblPr
    if tblPr.find(qn("w:tblLayout")) is None:
        lay=OxmlElement("w:tblLayout"); lay.set(qn("w:type"),"fixed"); tblPr.insert_element_before(lay,*_TBL_AFTER_LAYOUT)
    for row in table.rows:
        for i,c in enumerate(row.cells): c.width=Inches(widths_in[i])

def _brand_header(section):
    hp=section.header.paragraphs[0]; hp.alignment=WD_ALIGN_PARAGRAPH.LEFT; hp.paragraph_format.space_after=Pt(2)
    hp.add_run().add_picture(LOGO,width=Inches(2.4)); _p_border(hp,"bottom",ACCENT,10,6)

def _brand_footer(section,sygn,data_gen):
    fp=section.footer.paragraphs[0]; fp.paragraph_format.tab_stops.add_tab_stop(Inches(CW_IN),WD_TAB_ALIGNMENT.RIGHT)
    _p_border(fp,"top",ACCENT,4,4)
    _run(fp,f"{sygn}   \u00b7   Dokument wygenerowany przez Danaco Core CRS   \u00b7   {data_gen}",size=7.5,color=ACCENT2)
    _run(fp,"\tStrona ",size=7.5,color=ACCENT2); _field(fp,"PAGE"); _run(fp," z ",size=7.5,color=ACCENT2); _field(fp,"NUMPAGES")

def _setup_doc(tytul,sygn,data_gen):
    doc=Document(); sec=doc.sections[0]
    sec.page_width=Mm(210); sec.page_height=Mm(297)
    for m in ("top_margin","bottom_margin","left_margin","right_margin"): setattr(sec,m,Inches(1))
    doc.styles["Normal"].font.name=FONT; doc.styles["Normal"].font.size=Pt(10)
    try:
        z=doc.settings.element.find(qn("w:zoom"))
        if z is not None and z.get(qn("w:percent")) is None: z.set(qn("w:percent"),"100")
    except (AttributeError, KeyError, ValueError):
        # code-review #13: ustawienie zoomu jest WYŁĄCZNIE kosmetyczne (podgląd 100%).
        # Świadomie niekrytyczne — brak wpływu na treść/ważność pisma; zawężony wyjątek
        # zamiast blankietowego połykania. Nie logujemy (szum przy każdym dokumencie).
        pass
    _brand_header(sec); _brand_footer(sec,sygn,data_gen)
    p=doc.add_paragraph(); p.paragraph_format.space_before=Pt(6); p.paragraph_format.space_after=Pt(2)
    _run(p,tytul.upper(),size=20,bold=True,color=ACCENT,spacing=20)
    p2=doc.add_paragraph(); p2.paragraph_format.space_after=Pt(6)
    _run(p2,f"Sygn. akt {sygn}   \u00b7   wygenerowano przez Danaco Core CRS   \u00b7   {data_gen}",size=8.5,italic=True,color=ACCENT2)
    _p_border(p2,"left",ACCENT,24,8)
    return doc

def _heading(doc,text):
    p=doc.add_paragraph(); p.paragraph_format.space_before=Pt(12); p.paragraph_format.space_after=Pt(5)
    _run(p,text,size=11,bold=True,color=ACCENT,spacing=8); _p_border(p,"bottom",ACCENT,6,3)

def _sub(doc,text):
    p=doc.add_paragraph(); p.paragraph_format.space_before=Pt(6); p.paragraph_format.space_after=Pt(2)
    _run(p,text,size=10,bold=True,color=ACCENT2); return p

def _para(doc,text,justify=True,color=TEXT,bold=False):
    if isinstance(text,(list,tuple)): text="\n".join(str(x) for x in text) if text else "—"
    elif not isinstance(text,str): text=str(text) if text is not None else "—"
    p=doc.add_paragraph(); p.paragraph_format.space_after=Pt(3)
    if justify: p.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY
    _run(p,text,size=10,color=color,bold=bold); return p

def _bullet(doc,text):
    p=doc.add_paragraph(); p.paragraph_format.space_after=Pt(1); p.paragraph_format.left_indent=Inches(0.18)
    _run(p,"\u2022  "+text,size=10,color=TEXT); return p

def _meta_table(doc,rows):
    t=doc.add_table(rows=len(rows),cols=2); _fix_table(t,[2.15,CW_IN-2.15]); _cell_margins(t)
    for i,(k,v) in enumerate(rows):
        c0,c1=t.rows[i].cells
        _shade(c0,BAND if i%2 else ALT); _shade(c1,BAND if i%2 else "FFFFFF")
        _cell_borders(c0,top=True,bottom=True); _cell_borders(c1,top=True,bottom=True)
        _run(c0.paragraphs[0],str(k),size=9.5,bold=True,color=ACCENT2)
        col=TEXT
        if isinstance(v,tuple): v,col=v[0],v[1]
        _run(c1.paragraphs[0],str(v),size=10,color=col)

def _headed_table(doc,headers,data,widths,pusty_komunikat=None):
    # artefakt_luka: dla sekcji kompletnościowych (LEX/contra/mapa dowodów) pusty
    # `data` nie może być maskowany wierszem "— — —" udającym wpis. Gdy podano
    # `pusty_komunikat`, renderujemy jawny komunikat braku zamiast pustej tabeli.
    # Bez `pusty_komunikat` zachowujemy dotychczasowe zachowanie (wsteczna zgodność).
    if not data:
        if pusty_komunikat:
            _para(doc,pusty_komunikat,justify=False,color=ACCENT2); return
        data=[["—"]*len(headers)]
    t=doc.add_table(rows=1+len(data),cols=len(headers)); _fix_table(t,widths); _cell_margins(t)
    for j,h in enumerate(headers):
        c=t.rows[0].cells[j]; _shade(c,HEADER_FILL); _cell_borders(c)
        _run(c.paragraphs[0],h,size=9.5,bold=True,color=HEADER_TEXT)
    for i,row in enumerate(data):
        for j,val in enumerate(row):
            c=t.rows[1+i].cells[j]; _shade(c,BAND if i%2 else "FFFFFF"); _cell_borders(c,top=True,bottom=True)
            col=TEXT
            if isinstance(val,tuple): val,col=val[0],val[1]
            pr=c.paragraphs[0]
            if j==0 and len(str(val))<=3: pr.alignment=WD_ALIGN_PARAGRAPH.CENTER
            _run(pr,str(val),size=10,color=col)

# ── replikacja logiki silnika: lista kontrolna (13 warunków) ────────
def _lista_kontrolna(state,register,ledger):
    a=register.get("argumenty",[]); d=ledger.get("dokumenty",[]); bl=state.get("blokady_aktywne",{})
    lk=lambda x: bl.get(x,{}).get("unlocked",False)
    c={}
    c["rejestr_argumentow_kompletny"]=len(a)>0 and all(x.get("status") in ("aktywny","odrzucony") for x in a)
    # placeholder_jako_fakt: "kompletny" liczone jako 'niepusty I bez braków',
    # analogicznie do zalaczniki_kompletne (poniżej) — sama obecność dowodu nie
    # może zaliczać kompletności, gdy w ledger są pozycje o statusie 'brakujący'.
    # Załączniki mają osobny warunek (zalaczniki_kompletne), więc tu je pomijamy,
    # by tego samego braku nie liczyć dwukrotnie.
    dok_brak=[x for x in d if x.get("status")=="brakujący" and x.get("rola_w_pismie")!="załącznik"]
    c["dokumenty_kompletny"]=len(d)>0 and len(dok_brak)==0
    c["argumenty_do_pisma_po_reconstruction"]=not any(x.get("do_pisma")=="TAK" and x.get("reconstruction")=="wymagana" for x in a)
    c["killer_discovery_wykonany"]=bool(state.get("killer_path"))
    c["sciezki_wygrywajace_zakonczone"]=bool(state.get("sciezki_wygrywajace"))
    c["rekomendacja_strategiczna_zatwierdzona"]=bool(state.get("teoria_wybrana"))
    c["final_opinion_lock_odblokowany"]=lk("FINAL_OPINION")
    c["central_document_lock_odblokowany"]=lk("CENTRAL_DOCUMENT")
    c["brak_data_conflict"]=int(state.get("data_conflicts_count",0))<=2
    c["gate_0_przeszedl"]=bool(state.get("gate_0_passed"))
    c["gate_1_przeszedl"]=bool(state.get("gate_1_passed"))
    c["verified_output_contract"]=bool(state.get("verified_output_applied"))
    zal_brak=[x for x in d if x.get("rola_w_pismie")=="załącznik" and x.get("status")=="brakujący"]
    c["zalaczniki_kompletne"]=len(zal_brak)==0
    passed=sum(1 for v in c.values() if v)
    return {"checks":c,"passed":passed,"total":len(c),"all_passed":passed==len(c)}

def _stat(ok): return ("\u2713",OK) if ok else ("\u2717",BAD)

# migracja nazewnictwa (TYLKO display): etykiety bramek wg kanonu nazwy_kanon.json.
# Klucze listy kontrolnej (np. gate_0_przeszedl) pozostaj\u0105 nietkni\u0119te \u2014 to logika;
# tu mapujemy WY\u0141\u0104CZNIE renderowan\u0105 etykiet\u0119 operatora na pe\u0142n\u0105 nazw\u0119 kanonu.
_ETYKIETY_BRAMEK={"gate_0_przeszedl":"Bramka 0 \u00b7 Re\u017cim i rola",
                  "gate_1_przeszedl":"Bramka 1 \u00b7 Terminy"}

def _etykieta_warunku(klucz):
    """Etykieta warunku listy kontrolnej do wy\u015bwietlenia operatorowi. Dla kluczy
    bramek zwraca pe\u0142n\u0105 nazw\u0119 kanonu; dla pozosta\u0142ych \u2014 czyteln\u0105 form\u0119 z klucza."""
    return _ETYKIETY_BRAMEK.get(klucz,klucz.replace("_"," ").title())

# ════════════════════════════════════════════════════════════════════
# 1. MAPA SPRAWY — 14 sekcji (1:1 z build_mapa_sprawy)
# ════════════════════════════════════════════════════════════════════
def generuj_mape_sprawy(ctx,sciezka):
    """Mapa sprawy (TYPE 2) — z vault.akta (rekonstrukcja W1/W2/W3, dekompozycja 6w,
    hipotezy P1, harmonogram, mapa dowodowa). Autor: orchestrator (synteza przesiana). Branding Danaco."""
    ak=ctx.get("akta") or {}; m=ctx.get("meta") or {}
    rek=ak.get("rekonstrukcja_warstwy") or {}
    doc=_setup_doc("Mapa sprawy",m.get("sygnatura","\u2014"),m.get("data_gen","\u2014"))

    _heading(doc,"1. Os czasu (W1 \u2014 chronologia jako dowod)")
    w1=rek.get("W1_chronologia") or []
    _headed_table(doc,["Data","Zdarzenie","Pinpoint"],
        [[str(x.get("data","\u2014")),str(x.get("zdarzenie") or x.get("opis","\u2014")),str(x.get("pinpoint") or x.get("dokument","\u2014"))] for x in w1],
        [1.3,CW_IN-3.6,2.3],pusty_komunikat="[brak osi czasu \u2014 etap akta (W1) do uzupelnienia]")

    _heading(doc,"2. Mapa faktow i dowodow (W2 \u00b7 ciezar art. 6 KC)")
    w2=rek.get("W2_mapa_faktow") or []
    _headed_table(doc,["Fakt","Status","Dowod (pinpoint)"],
        [[str(x.get("fakt") or x.get("teza","\u2014")),str(x.get("status","\u2014")),
          ("; ".join(str(d) for d in (x.get("dowody") or [])))[:120] or "\u2014"] for x in w2],
        [CW_IN-4.0,1.2,2.8],pusty_komunikat="[brak mapy faktow \u2014 etap akta (W2) do uzupelnienia]")

    _heading(doc,"3. Analiza argumentacyjna i osie sporu (W3)")
    w3=rek.get("W3_argumentacja")
    if isinstance(w3,(list,tuple)) and w3:
        for x in w3: _bullet(doc,str(x))
    elif isinstance(w3,str) and w3.strip(): _para(doc,w3)
    else: _para(doc,"[brak analizy argumentacyjnej \u2014 etap akta (W3) do uzupelnienia]",justify=False,color=ACCENT2)

    _heading(doc,"4. Dekompozycja narracji przeciwnika (6 wymiarow)")
    dek=ak.get("dekompozycja_narracji") or {}
    wym=dek.get("wymiary") if isinstance(dek.get("wymiary"),dict) else (dek if isinstance(dek,dict) else {})
    rows=[]
    for k,v in (wym or {}).items():
        if k in ("pary_adwersaryjne_v7",): continue
        rows.append([str(k),(" ; ".join(str(z) for z in v) if isinstance(v,(list,tuple)) else str(v))[:160]])
    _headed_table(doc,["Wymiar","Ustalenie (co eksponuje / co przemilcza)"],rows,[1.7,CW_IN-1.7],
        pusty_komunikat="[brak dekompozycji \u2014 etap akta (M4 BLOK A) do uzupelnienia]")

    _heading(doc,"5. Hipotezy obalajace wiarygodnosc (P1 \u00b7 cross-fact)")
    hip=ak.get("hipotezy_niewiarygodnosci") or []
    if hip:
        for i,h in enumerate(hip,1):
            _sub(doc,f"H{i} \u00b7 sila: {h.get('sila','\u2014')}")
            _para(doc,str(h.get("teza","\u2014")))
            dow=h.get("dowody_pinpoint") or h.get("dowody") or []
            if dow: _para(doc,"Dowody: "+"; ".join(str(d) for d in dow),justify=False,color=ACCENT2)
            if h.get("warunek_obalenia"): _para(doc,"Warunek obalenia: "+str(h["warunek_obalenia"]),justify=False,color=ACCENT2)
    else:
        _para(doc,"[brak hipotez P1 \u2014 silnik korelacji (korelacje_silnik) nieuruchomiony lub brak sprzecznosci]",justify=False,color=ACCENT2)

    _heading(doc,"6. Harmonogram i terminy krytyczne")
    har=ak.get("harmonogram") or {}
    tk=har.get("terminy_krytyczne") or har.get("os_czasu") or []
    _headed_table(doc,["Termin / data","Czynnosc","Skutek/uwaga"],
        [[str(x.get("data","\u2014")),str(x.get("czynnosc") or x.get("zdarzenie","\u2014")),str(x.get("skutek","\u2014"))] for x in tk] if isinstance(tk,list) else [],
        [1.4,CW_IN-3.8,2.4],pusty_komunikat="[brak harmonogramu \u2014 etap akta (M5) do uzupelnienia]")

    _heading(doc,"7. Mapa dowodowa \u2014 ciezar, luki, wnioski dowodowe")
    md=ak.get("mapa_dowodowa") or {}
    if md.get("ciezar"): _para(doc,"Ciezar dowodu: "+str(md["ciezar"]))
    lk=md.get("luki") or []
    if lk:
        _sub(doc,"Luki dowodowe:")
        for x in lk: _bullet(doc,str(x))
    wd=md.get("wnioski_dow") or md.get("wnioski") or []
    if wd:
        _sub(doc,"Wnioski dowodowe (art. 235(1) KPC):")
        for x in wd: _bullet(doc,str(x))
    if not (md.get("ciezar") or lk or wd):
        _para(doc,"[brak mapy dowodowej \u2014 etap akta (M6) do uzupelnienia]",justify=False,color=ACCENT2)
    return _zapisz_pdf(doc,sciezka)

# ════════════════════════════════════════════════════════════════════
# 2. KARTA KONTROLNA — 6 sekcji (1:1 z build_karta_kontrolna)
# ════════════════════════════════════════════════════════════════════
_LOCKI=[("FINAL_OPINION","FINAL_OPINION_LOCK"),("CENTRAL_DOCUMENT","CENTRAL_DOCUMENT_LOCK"),
        ("REANALYSIS_AUDIT","REANALYSIS_AUDIT"),("ARGUMENT_ALREADY_PRESENT","ARGUMENT_ALREADY_PRESENT_CHECK"),
        ("SOURCE_OR_SILENCE","SOURCE OR SILENCE"),("NEGATIVE_CLAIM","NEGATIVE CLAIM PROTOCOL"),
        ("CASE_LAW","LEX/CASE LAW VALIDATOR"),("VERIFIED_OUTPUT","VERIFIED OUTPUT CONTRACT")]

def generuj_karte_kontrolna(ctx,sciezka):
    """Karta sprawy (TYPE 1) — z vault.case (strony, rezim, terminy, koszty, sygnatura,
    powiazania). Autor: orchestrator. Bramki 0/1/7. Branding Danaco."""
    ca=ctx.get("case") or {}; m=ctx.get("meta") or {}; br=ctx.get("bramki") or {}
    doc=_setup_doc("Karta sprawy",m.get("sygnatura","\u2014"),m.get("data_gen","\u2014"))

    _heading(doc,"1. Strony i role procesowe")
    strony=ca.get("strony") or []
    _headed_table(doc,["Rola","Oznaczenie / nazwa","Dane / status"],
        [[str(x.get("rola","\u2014")),str(x.get("nazwa","\u2014")),str(x.get("dane") or x.get("reprezentacja","\u2014"))[:120]] for x in strony],
        [1.6,CW_IN-4.0,2.4],pusty_komunikat="[brak stron \u2014 etap case (M1) do uzupelnienia]")

    _heading(doc,"2. Rezim procesowy i wlasciwosc (bramka 0)")
    rz=ca.get("rezim_procesowy") or {}
    wl=rz.get("wlasciwosc") if isinstance(rz.get("wlasciwosc"),dict) else {}
    _meta_table(doc,[("Rezim",str(rz.get("rezim","\u2014"))),("Tryb",str(rz.get("tryb","\u2014"))),
        ("Droga sadowa",str(rz.get("droga_sadowa") or wl.get("droga","\u2014"))),
        ("Wlasciwosc rzeczowa",str(wl.get("rzeczowa","\u2014"))),("Wlasciwosc miejscowa",str(wl.get("miejscowa","\u2014"))),
        ("Podstawy",("; ".join(str(p) for p in (wl.get("podstawa") or rz.get("podstawy") or []))) or "\u2014")])

    _heading(doc,"3. Terminy materialne i procesowe (bramka 1)")
    tw=ca.get("terminy_wejsciowe") or {}
    prz=tw.get("przedawnienie") if isinstance(tw.get("przedawnienie"),dict) else {}
    _meta_table(doc,[("Przedawnienie \u2014 stan",(str(prz.get("stan","\u2014")),BAD if prz.get("stan")=="PRZEDAWNIONE" else (WARN if prz.get("stan")=="RYZYKO" else OK))),
        ("Termin (lata)",str(prz.get("termin_lat","\u2014"))),("Podstawa",str(prz.get("podstawa","\u2014")))])
    tp=tw.get("terminy_proc") or []
    if tp:
        _headed_table(doc,["Termin","Czynnosc","Data/skutek"],
            [[str(x.get("nazwa","\u2014")),str(x.get("czynnosc","\u2014")),str(x.get("data") or x.get("skutek","\u2014"))] for x in tp],[1.6,CW_IN-4.0,2.4])

    _heading(doc,"4. Koszty i ryzyko kosztowe (bramka 1)")
    ko=ca.get("koszty") or {}
    _meta_table(doc,[("WPS",str(ko.get("wps","\u2014"))),("Oplata",str(ko.get("oplata","\u2014"))),
        ("Podstawa oplaty",str(ko.get("oplata_podstawa","\u2014"))),("Wynagrodzenie peln.",str(ko.get("wynagrodzenie","\u2014"))),
        ("Ryzyko kosztowe (art. 98 KPC)",str(ko.get("ryzyko","\u2014")))])

    _heading(doc,"5. Sygnatura i instancja")
    sy=ca.get("sygnatura") or {}
    _meta_table(doc,[("Sad",str(sy.get("sad","\u2014"))),("Sygnatura",str(sy.get("sygn","\u2014"))),("Instancja",str(sy.get("instancja","\u2014")))])

    _heading(doc,"6. Powiazania (res iudicata \u00b7 litispendencja \u00b7 portfolio)")
    pw=ca.get("powiazania") or {}
    poz=pw.get("poziome") or []; pio=pw.get("pionowe") or []
    if poz:
        _sub(doc,"Powiazania poziome (res iudicata / litispendencja / art. 366 KPC):")
        for x in poz: _bullet(doc,str(x))
    if pio:
        _sub(doc,"Powiazania pionowe / portfolio:")
        for x in pio: _bullet(doc,str(x))
    if not (poz or pio): _para(doc,"[brak zidentyfikowanych powiazan \u2014 bramka 7 POMINIETA jesli brak danych portfolio]",justify=False,color=ACCENT2)

    _heading(doc,"Status bramek (0 \u00b7 1 \u00b7 7)")
    rows=[]
    for k in ("0","1","7"):
        v=(br.get(k) if isinstance(br,dict) else None) or (br.get(int(k)) if isinstance(br,dict) else None)
        st_=(v.get("status") if isinstance(v,dict) else v) or "\u2014"
        rows.append([f"Bramka {k}",(str(st_),OK if st_=="PASS" else (BAD if st_=="FAIL" else WARN))])
    _meta_table(doc,rows)
    return _zapisz_pdf(doc,sciezka)

# ════════════════════════════════════════════════════════════════════
# 3. ANALIZA PRAWNA — struktury agentów 2–6 + streszczenie Orchestratora
# ════════════════════════════════════════════════════════════════════
def generuj_analize_prawna(ctx,sciezka):
    """Analiza prawna (TYPE 3 KEYSTONE) — z vault.ratio (podstawy, orzecznictwo, zgodnosc,
    subsumpcja kotwice 5-el, argumentacja, kandydaci linia). Autor: orchestrator. Bramki 3/7/8."""
    ra=ctx.get("ratio") or {}; m=ctx.get("meta") or {}
    doc=_setup_doc("Analiza prawna",m.get("sygnatura","\u2014"),m.get("data_gen","\u2014"))

    _heading(doc,"1. Podstawy prawne i metryki temporalne (R1 \u00b7 tempus regit actum)")
    pp=ra.get("podstawy_prawne") or []
    def _mt(x):
        mt=x.get("metryka_temporalna")
        return str(mt.get("w_dacie_zdarzenia","\u2014")) if isinstance(mt,dict) else str(mt or "\u2014")
    _headed_table(doc,["Norma","Metryka temporalna","Teza / zastosowanie"],
        [[str(x.get("norma","\u2014")),_mt(x),str(x.get("teza") or x.get("komentarz","\u2014"))[:140]] for x in pp],
        [1.8,1.8,CW_IN-3.6],pusty_komunikat="[brak podstaw prawnych \u2014 etap ratio (M1) do uzupelnienia]")

    _heading(doc,"2. Orzecznictwo i linie (ranking sily \u00b7 prowenancja \u2014 bramka 3)")
    orz=ra.get("orzecznictwo") or []
    def _sila(x):
        rs=x.get("ranking_sily")
        return f"  \u00b7  sila {rs.get('waga','\u2014')}" if isinstance(rs,dict) else ""
    _headed_table(doc,["Sygnatura / pozycja","Prowenancja (pinpoint)","Teza / sila"],
        [[str(x.get("oznaczenie") or x.get("cytat_pinpoint","\u2014")),str(x.get("prowenancja","\u2014"))[:60],
          str(x.get("teza","\u2014"))[:120]+_sila(x)] for x in orz],
        [1.8,1.8,CW_IN-3.6],pusty_komunikat="[brak orzecznictwa \u2014 etap ratio (M2) do uzupelnienia]")

    _heading(doc,"3. Kontrola zgodnosci konstytucyjno-konwencyjnej")
    zk=ra.get("zgodnosc_konst")
    if isinstance(zk,dict) and zk: _meta_table(doc,[(k,str(v)) for k,v in list(zk.items())[:6]])
    else: _para(doc,"Nie dotyczy / modul M3 nieaktywny (brak zarzutu niekonstytucyjnosci).",justify=False,color=ACCENT2)

    _heading(doc,"4. Subsumpcja \u2014 kotwice 5-elementowe (norma / prog / fakt / dowod / skutek)")
    sub=ra.get("subsumpcja") or []
    if sub:
        for i,k in enumerate(sub,1):
            war=k.get("warianty") if isinstance(k.get("warianty"),dict) else {"A":k}
            for wkey,w in war.items():
                _sub(doc,f"Kotwica K{i}"+(("\u00b7"+wkey) if wkey!="A" else ""))
                _meta_table(doc,[("Norma",str(w.get("norma","\u2014"))),("Prog",str(w.get("prog","\u2014"))),
                    ("Fakt",str(w.get("fakt","\u2014"))),("Dowod",str(w.get("dowod","\u2014"))),("Skutek",str(w.get("skutek","\u2014")))])
    else: _para(doc,"[brak kotwic subsumpcyjnych \u2014 etap ratio (M4) do uzupelnienia]",justify=False,color=ACCENT2)

    _heading(doc,"5. Argumentacja nieoczywista")
    ar=ra.get("argumentacja_niezbo") or {}
    kg=ar.get("klauzule_gen") or []; ls=ar.get("lex_specialis_ukryta") or ar.get("lex_specialis") or []
    if kg:
        _sub(doc,"Klauzule generalne:")
        for x in kg: _bullet(doc,str(x))
    if ls:
        _sub(doc,"Lex specialis (ukryta):")
        for x in ls: _bullet(doc,str(x))
    if ar.get("synteza"): _para(doc,"Synteza: "+str(ar["synteza"]))
    if not (kg or ls or ar.get("synteza")): _para(doc,"[brak argumentacji nieoczywistej \u2014 etap ratio (M5) do uzupelnienia]",justify=False,color=ACCENT2)

    _heading(doc,"6. Kandydaci na linie wiodaca")
    kl=ra.get("kandydaci_linia") or []
    _headed_table(doc,["Kotwica","Sila wstepna","Uzasadnienie"],
        [[str(x.get("id") or x.get("kotwica","\u2014")),str(x.get("sila_wstepna","\u2014")),str(x.get("uzasadnienie","\u2014"))[:140]] for x in kl],
        [1.2,1.2,CW_IN-2.4],pusty_komunikat="[brak kandydatow na linie \u2014 przekazanie do etapu strategia]")
    return _zapisz_pdf(doc,sciezka)

# ════════════════════════════════════════════════════════════════════
# 4. DOSSIER SPRAWY — memorandum na rozprawę (synteza Mapa+Karta+Analiza)
# ════════════════════════════════════════════════════════════════════
def generuj_dossier_sprawy(ctx,sciezka):
    """Memorandum strategiczne (TYPE 4) — z vault.strategia (linia wiodaca + model sily S,
    armata, kontrargumentacja 6w, prognoza + ryzyko ogona, ugoda, linie zapasowe).
    Autor: orchestrator. Bramki 7/9. Branding Danaco."""
    sg=ctx.get("strategia") or {}; m=ctx.get("meta") or {}
    doc=_setup_doc("Memorandum strategiczne",m.get("sygnatura","\u2014"),m.get("data_gen","\u2014"))

    _heading(doc,"1. Linia wiodaca (model sily S = 0.4*min(ogniwa) + 0.6*EV)")
    lw=sg.get("linia_wiodaca") or []
    if lw:
        for i,l in enumerate(lw,1):
            ms=l.get("model_sily") or {}
            _sub(doc,f"Linia L{i}  \u00b7  S = {ms.get('S','\u2014')}  (min ogniw {ms.get('min_ogniwa','\u2014')} \u00b7 EV {ms.get('EV','\u2014')})")
            for o in (l.get("ogniwa") or []): _bullet(doc,str(o if not isinstance(o,dict) else o.get("opis") or o.get("teza","\u2014")))
    else: _para(doc,"[brak linii wiodacej \u2014 etap strategia (M3 trigger) do uzupelnienia]",justify=False,color=ACCENT2)

    _heading(doc,"2. Armata \u2014 ofensywne podwazenie linii przeciwnika (R10)")
    arm=sg.get("armata") or {}
    if arm:
        _meta_table(doc,[("Punkt nosny przeciwnika",str(arm.get("punkt_nosny_przeciwnika") or arm.get("punkt_nosny","\u2014"))),
            ("Cios",str(arm.get("cios","\u2014"))),("Sila kalkulowana",str(arm.get("sila_kalkulowana","\u2014")))])
    else: _para(doc,"[brak armaty \u2014 etap strategia (M2) do uzupelnienia]",justify=False,color=ACCENT2)

    _heading(doc,"3. Macierz kontrargumentow (6 wymiarow + riposty + ryzyko)")
    ka=sg.get("kontrargumentacja") or {}
    m6=ka.get("macierz_6w") if isinstance(ka.get("macierz_6w"),dict) else (ka if isinstance(ka,dict) else {})
    rows=[]
    for wym,v in (m6 or {}).items():
        if isinstance(v,dict): rows.append([str(wym),str(v.get("kontrargument") or v.get("opis","\u2014"))[:90],str(v.get("ryzyko","\u2014"))])
        else: rows.append([str(wym),str(v)[:90],"\u2014"])
    _headed_table(doc,["Wymiar","Kontrargument","Ryzyko"],rows,[1.6,CW_IN-2.4,0.8],
        pusty_komunikat="[brak macierzy kontrargumentow \u2014 etap strategia (M1) do uzupelnienia]")

    _heading(doc,"4. Prognoza ilosciowa (3 scenariusze \u00b7 ryzyko ogona R4)")
    pr=sg.get("prognoza") or {}
    sc=pr.get("scenariusze") or []
    _headed_table(doc,["Scenariusz","Prawd. (p)","Wynik (PLN)"],
        [[str(x.get("nazwa") or i),str(x.get("p","\u2014")),str(x.get("wynik_pln") or x.get("wynik","\u2014"))] for i,x in enumerate(sc,1)],
        [CW_IN-3.4,1.4,2.0],pusty_komunikat="[brak scenariuszy \u2014 etap strategia (M4) do uzupelnienia]")
    if pr.get("EV") is not None: _para(doc,f"Wartosc oczekiwana (EV): {pr.get('EV')}   \u00b7   prog ugodowy: {pr.get('prog_ugodowy','\u2014')}",justify=False,color=ACCENT)
    ro=pr.get("ryzyko_ogona") or {}
    if ro: _meta_table(doc,[("Maks. strata",str(ro.get("max_strata","\u2014"))),("P(ruina)",str(ro.get("p_ruina","\u2014"))),("Koszty ogona",str(ro.get("koszty_ogon","\u2014")))])

    _heading(doc,"5. Ugoda \u2014 widelki \u00b7 BATNA \u00b7 ocena oferty")
    ug=sg.get("ugoda") or {}
    wi=ug.get("widelki") if isinstance(ug.get("widelki"),dict) else {}
    _meta_table(doc,[("Widelki ugodowe",(f"{wi.get('min','\u2014')} \u2013 {wi.get('max','\u2014')}" if wi else str(ug.get("widelki","\u2014")))),
        ("BATNA",str(ug.get("BATNA","\u2014"))),("Ocena oferty",str(ug.get("ocena_oferty","\u2014")))])

    _heading(doc,"6. Linie zapasowe (na 3xFAIL w probnym sadzie)")
    lz=sg.get("linie_zapasowe") or []
    if lz:
        for i,l in enumerate(lz,1): _bullet(doc,f"Z{i}: "+str(l if not isinstance(l,dict) else l.get("opis") or l.get("teza","\u2014")))
    else: _para(doc,"[brak linii zapasowych \u2014 opcjonalne]",justify=False,color=ACCENT2)

    _heading(doc,"7. Rekomendacja strategiczna")
    _para(doc,str(sg.get("rekomendacja") or "Rekomendacja: prowadzic linie wiodaca L1; ugoda akceptowalna w widelkach powyzej progu EV; przy 3xFAIL w sad \u2014 przejscie na linie zapasowa."))
    return _zapisz_pdf(doc,sciezka)

# ════════════════════════════════════════════════════════════════════
# 5. DRAFT PISMA (TYPE 5) — artefakt DANACO w układzie A–G + watermark
#    Decyzja właściciela 29.06: draft = artefakt Danaco (branding wspólny
#    z karta/mapa/analiza/memorandum), NIE pismo operatora. To KONSPEKT
#    pisma do akceptacji; pełne pismo procesowe (TYPE 6) powstaje osobno,
#    napisane/rozwinięte z zatwierdzonego draftu (NIE 1:1).
#    Spec treści: draft_pisma.md (A–G).
# ════════════════════════════════════════════════════════════════════
_SEKCJE_AG=[("A","Komparycja procesowa"),("B","Tytuł dokumentu"),
            ("C","Podstawa prawna i faktyczna"),("D","Wstęp i wprowadzenie"),
            ("E","Petitum — żądania i wnioski"),("F","Uzasadnienie"),
            ("G","Konkluzja i wnioski końcowe")]

def generuj_draft_pisma(ctx,sciezka):
    """Draft pisma (TYPE 5) — artefakt DANACO (branding Danaco Core CRS) w strukturze
    A–G, ze znakiem 'DRAFT — do zatwierdzenia'. Podgląd wewnętrzny do akceptacji
    operatora; NIE pismo procesowe. ctx.draft: {profil?, sekcje: {A..G: str|list}}.
    Brakujące sekcje → '[do uzupełnienia w redakcji]' (nie udaje treści)."""
    dr=ctx.get("draft") or {}; m=ctx.get("meta") or {}
    doc=_setup_doc("Draft pisma — do zatwierdzenia",m.get("sygnatura","—"),m.get("data_gen","—"))
    # ── Banner/watermark DRAFT (artefakt wewnętrzny, NIE pismo sądowe) ──
    b=doc.add_paragraph(); b.paragraph_format.space_after=Pt(8); b.alignment=WD_ALIGN_PARAGRAPH.CENTER
    _run(b,"⚠  DRAFT — DO ZATWIERDZENIA   ·   podgląd wewnętrzny Danaco Core CRS   ·   NIE jest pismem procesowym",
         size=10,bold=True,color=WARN)
    _p_border(b,"top",WARN,8,4); _p_border(b,"bottom",WARN,8,4)
    if dr.get("profil"): _para(doc,f"Profil pisma (konspekt): {dr['profil']}",justify=False,color=ACCENT2)
    sek=dr.get("sekcje") if isinstance(dr.get("sekcje"),dict) else {}
    for lit,tyt in _SEKCJE_AG:
        _heading(doc,f"{lit}. {tyt}")
        tr=sek.get(lit) or sek.get(tyt) or dr.get(lit)
        if isinstance(tr,(list,tuple)):
            if tr:
                for el in tr: _bullet(doc,str(el))
            else: _para(doc,"[do uzupełnienia w redakcji]",justify=False,color=ACCENT2)
        elif isinstance(tr,str) and tr.strip():
            _para(doc,tr)
        else:
            _para(doc,"[do uzupełnienia w redakcji]",justify=False,color=ACCENT2)
    _heading(doc,"Status")
    _para(doc,"Konspekt pisma w układzie A–G wymaga akceptacji operatora. Po zatwierdzeniu "
              "pełne pismo procesowe (TYPE 6) zostaje napisane/rozwinięte z draftu na szablonie "
              "operatora — NIE jest kopią 1:1.",justify=True,color=ACCENT2)
    return _zapisz_pdf(doc,sciezka)

# ════════════════════════════════════════════════════════════════════
# RENDERER ARTEFAKTU — składa OPRACOWANIE orchestratora na brandingu Danaco.
# Artefakt = opracowanie (synteza + analiza wykonana przez orchestratora na
# podstawie vault i całości analiz etapów), NIE zrzut pól vault. Nagłówki =
# czysty polski autorstwa orchestratora; BEZ technikaliów (bramki/agenci/R-serie/
# „[do uzupełnienia]"/surowe wartości typu True). Silnik tylko renderuje.
# ════════════════════════════════════════════════════════════════════
def _teza(doc,text):
    """Wyróżniony lead jednozdaniowy (sedno/wniosek) — pogrubiony, w kolorze akcentu.
    Bez pionowej ramki (świadomie — jedyna pionowa kreska to akcent przy podtytule)."""
    p=doc.add_paragraph(); p.paragraph_format.space_before=Pt(4); p.paragraph_format.space_after=Pt(6)
    _run(p,str(text),size=10.5,bold=True,color=ACCENT)
    return p

def _defpar(doc,label,text):
    """Punkt definicyjny: pogrubiony lead + treść — skanowalny zamiast prozy."""
    p=doc.add_paragraph(); p.paragraph_format.space_after=Pt(3); p.paragraph_format.left_indent=Inches(0.18)
    p.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY
    _run(p,"▪  ",size=10,bold=True,color=ACCENT)
    _run(p,str(label),size=10,bold=True,color=ACCENT2)
    if text: _run(p," — "+str(text),size=10,color=TEXT)
    return p

def _blok(doc,lead,text):
    """Separowany pasaż na DŁUGĄ treść (mowa końcowa, analiza dowodu, cytat+wywód):
    pogrubiony lead-tytuł + treść. Separacja przez lead i odstępy — BEZ pionowej ramki."""
    if lead:
        pl=doc.add_paragraph(); pl.paragraph_format.space_before=Pt(8); pl.paragraph_format.space_after=Pt(1)
        _run(pl,str(lead),size=10,bold=True,color=ACCENT2)
    p=doc.add_paragraph(); p.paragraph_format.space_after=Pt(5)
    p.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY
    _run(p,str(text),size=10,color=TEXT)
    return p

def renderuj_artefakt(ctx,sciezka):
    """Renderuje opracowanie orchestratora na brandingu Danaco Core CRS.
    Artefakt = narzędzie do SZYBKIEJ analizy: maksimum podziału (tabele, listy
    definicyjne, tezy, krótkie akapity), minimum ciągłej prozy. Bloki:
       {typ:"naglowek"|"podtytul"|"akapit", tekst}
       {typ:"teza", tekst}                                  — wyróżniony lead
       {typ:"blok", lead?, tekst}                            — separowany pasaż na DŁUGĄ treść
       {typ:"lista"|"lista_num", punkty:[...]}
       {typ:"lista_def", pary:[[lead,tresc],...]}           — pogrubiony lead + treść
       {typ:"tabela_meta", wiersze:[[klucz,wartosc],...]}
       {typ:"tabela", naglowki:[...], wiersze:[[...],...], szerokosci?:[...], pusty?:str}"""
    m=ctx.get("meta") or {}
    doc=_setup_doc(ctx.get("tytul","Dokument"),m.get("sygnatura","—"),m.get("data_gen","—"))
    wm=ctx.get("watermark")
    if wm:
        bp=doc.add_paragraph(); bp.paragraph_format.space_after=Pt(8); bp.alignment=WD_ALIGN_PARAGRAPH.CENTER
        _run(bp,str(wm),size=10,bold=True,color=WARN); _p_border(bp,"top",WARN,8,4); _p_border(bp,"bottom",WARN,8,4)
    for blk in (ctx.get("bloki") or []):
        t=blk.get("typ")
        if t=="naglowek": _heading(doc,str(blk.get("tekst","")))
        elif t=="podtytul": _sub(doc,str(blk.get("tekst","")))
        elif t=="teza": _teza(doc,str(blk.get("tekst","")))
        elif t=="akapit": _para(doc,str(blk.get("tekst","")))
        elif t=="lista":
            for x in (blk.get("punkty") or []): _bullet(doc,str(x))
        elif t=="lista_num":
            for i,x in enumerate(blk.get("punkty") or [],1): _para(doc,f"{i}. {x}")
        elif t=="lista_def":
            for par in (blk.get("pary") or []):
                lead,tresc=(par[0],par[1]) if isinstance(par,(list,tuple)) and len(par)>1 else (par,"")
                _defpar(doc,lead,tresc)
        elif t=="blok": _blok(doc,blk.get("lead"),str(blk.get("tekst","")))
        elif t=="tabela_meta": _meta_table(doc,blk.get("wiersze") or [])
        elif t=="tabela":
            ngl=blk.get("naglowki") or []; szer=blk.get("szerokosci")
            if not szer and ngl: szer=[round(CW_IN/len(ngl),2)]*len(ngl)
            _headed_table(doc,ngl,blk.get("wiersze") or [],szer or [CW_IN],blk.get("pusty"))
    return _zapisz_pdf(doc,sciezka)

# ════════════════════════════════════════════════════════════════════
# RENDERER MARKDOWN — wersja artefaktu dla OKNA HUB (pulpit czyta tresc z .md).
# Te same bloki co renderuj_artefakt, bez brandingu/logo — czysta tresc do
# podgladu w karcie sprawy. Domyka R-4 (HUB renderuje z plik_md).
# ════════════════════════════════════════════════════════════════════
def _md_esc(s):
    return str(s if s is not None else "").replace("|","\\|").replace("\n"," ").strip()

def bloki_na_md(ctx):
    """Opracowanie orchestratora (ctx.bloki) → czysty Markdown dla pulpitu HUB."""
    m=ctx.get("meta") or {}; L=[]
    L.append(f"# {ctx.get('tytul','Dokument')}")
    podp=" · ".join(x for x in [
        (f"Sygn. akt {m.get('sygnatura')}" if m.get('sygnatura') else None),
        "Danaco Core CRS", m.get("data_gen")] if x)
    if podp: L.append(f"*{podp}*")
    if ctx.get("watermark"): L.append(f"> **{ctx['watermark']}**")
    for b in (ctx.get("bloki") or []):
        t=b.get("typ")
        if t=="naglowek": L.append(f"\n## {b.get('tekst','')}")
        elif t=="podtytul": L.append(f"\n### {b.get('tekst','')}")
        elif t=="teza": L.append(f"\n> **{b.get('tekst','')}**")
        elif t=="akapit": L.append(f"\n{b.get('tekst','')}")
        elif t=="blok":
            if b.get("lead"): L.append(f"\n**{b.get('lead')}**")
            L.append(f"\n{b.get('tekst','')}")
        elif t=="lista":
            L.append(""); [L.append(f"- {x}") for x in (b.get('punkty') or [])]
        elif t=="lista_num":
            L.append(""); [L.append(f"{i}. {x}") for i,x in enumerate(b.get('punkty') or [],1)]
        elif t=="lista_def":
            L.append("")
            for par in (b.get("pary") or []):
                lead,tresc=(par[0],par[1]) if isinstance(par,(list,tuple)) and len(par)>1 else (par,"")
                L.append(f"- **{lead}**"+(f" — {tresc}" if tresc else ""))
        elif t=="tabela_meta":
            L.append("")
            for w in (b.get("wiersze") or []):
                if isinstance(w,(list,tuple)) and len(w)>=2:
                    L.append(f"- **{_md_esc(w[0])}:** {_md_esc(w[1])}")
        elif t=="tabela":
            ngl=b.get("naglowki") or []; wiersze=b.get("wiersze") or []
            if ngl:
                L.append("")
                L.append("| "+" | ".join(_md_esc(h) for h in ngl)+" |")
                L.append("| "+" | ".join("---" for _ in ngl)+" |")
                for w in wiersze:
                    cells=[_md_esc(c) for c in (w if isinstance(w,(list,tuple)) else [w])]
                    cells+=[""]*(len(ngl)-len(cells))
                    L.append("| "+" | ".join(cells[:len(ngl)])+" |")
    return "\n".join(L)+"\n"

def zapisz_md(ctx,sciezka):
    """Zapisuje markdownowa wersje artefaktu obok PDF (ta sama baza nazwy, .md)."""
    base=os.path.splitext(sciezka)[0]; sciezka_md=base+".md"
    os.makedirs(os.path.dirname(os.path.abspath(sciezka_md)) or ".",exist_ok=True)
    with open(sciezka_md,"w",encoding="utf-8") as f:
        f.write(bloki_na_md(ctx))
    return sciezka_md

# ── Wywołanie pakietowe (Orchestrator) ──────────────────────────────
def generuj_pakiet_analityczny(ctx,katalog):
    os.makedirs(katalog,exist_ok=True)
    return [generuj_mape_sprawy(ctx,os.path.join(katalog,"01_mapa_sprawy.pdf")),
            generuj_karte_kontrolna(ctx,os.path.join(katalog,"02_karta_kontrolna_teczki.pdf")),
            generuj_analize_prawna(ctx,os.path.join(katalog,"03_analiza_prawna.pdf"))]
