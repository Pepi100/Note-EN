import os
import requests
import re
import sys
from PyPDF2 import PdfReader, PdfWriter

# Configuration
BASE_PATH = "C:/Users/radun/Desktop/Note-EN/public/teste/bac"
YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026]
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

# Subject mapping: (keyword, base_url)
SUBJECT_CONFIG = {
    "romana": {
        "uman": ("Uman", "https://subiectebac.ro/romana/"),
        "real": ("Real", "https://subiectebac.ro/romana/")
    },
    "mate": {
        "mateinfo": ("Mate-Info", "https://subiectebac.ro/mate/"),
        "stiinte": ("Științe ale naturii", "https://subiectebac.ro/mate/"),
        "tehnologic": ("Tehnologic", "https://subiectebac.ro/mate/"),
        "pedagogic": ("Pedagogic", "https://subiectebac.ro/mate/")
    },
    "info": {
        "mateinfoC": ("Mate-Info – C/C++", "https://subiectebac.ro/info/"),
        "mateinfoPascal": ("Mate-Info – Pascal", "https://subiectebac.ro/info/"),
        "stiinteC": ("Științe ale naturii – C/C++", "https://subiectebac.ro/info/"),
        "stiintePascal": ("Științe ale naturii – Pascal", "https://subiectebac.ro/info/")
    },
    "istorie": {
        "oficiale": ("Istorie", "https://subiectebac.ro/istorie/")
    }
}


def download_pdf(url, dest_path):
    try:
        response = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=30)
        response.raise_for_status()
        with open(dest_path, "wb") as f:
            f.write(response.content)
        return True
    except Exception as e:
        print(f"Error downloading {url}: {e}")
        return False


def merge_pdfs(subject_path, barem_path, output_path):
    try:
        reader_sub = PdfReader(subject_path)
        reader_bar = PdfReader(barem_path)
        writer = PdfWriter()
        for page in reader_sub.pages:
            writer.add_page(page)
        for page in reader_bar.pages:
            writer.add_page(page)
        with open(output_path, "wb") as f:
            writer.write(f)
        return True
    except Exception as e:
        print(f"Error merging {subject_path} and {barem_path}: {e}")
        return False


def main():
    for subj, profiles in SUBJECT_CONFIG.items():
        for prof, (keyword, base_url) in profiles.items():
            print(f"Processing {subj} - {prof}...")
            for year in YEARS:
                if subj == "romana":
                    year_url = f"https://subiectebac.ro/romana/romana_{year}.html"
                elif subj == "info":
                    year_url = f"https://subiectebac.ro/info/info_{year}.html"
                elif subj == "mate":
                    year_url = f"https://subiectebac.ro/mate/matematica_{year}.html"
                elif subj == "istorie":
                    year_url = f"https://subiectebac.ro/istorie/istorie_{year}.html"
                else:
                    continue
                print(f"  Year {year}: visiting {year_url}")
                try:
                    resp = requests.get(year_url, headers={"User-Agent": USER_AGENT}, timeout=30)
                    resp.raise_for_status()
                    content = resp.text
                    all_tags = re.findall(r'<a[^>]*href=\"([^\"]+)\"[^>]*>(.*?)</a>', content, re.DOTALL)
                    sub_url = None
                    bar_url = None
                    priorities = ["vară", "toamnă", "specială"]
                    for target in priorities:
                        for url, text in all_tags:
                            text_lower = text.lower()
                            if (target in text_lower and
                                str(year) in text_lower and
                                keyword.lower() in text_lower and
                                "rezerva" not in text_lower and
                                "model" not in text_lower and
                                "simulare" not in text_lower and
                                url.lower().endswith(".pdf")):
                                if not url.startswith("http"):
                                    url = base_url + url
                                if "subiect" in text_lower or "varanta" in text_lower:
                                    sub_url = url
                                elif "barem" in text_lower:
                                    bar_url = url
                                if sub_url and bar_url:
                                    break
                        if sub_url and bar_url:
                            break
                    if sub_url and bar_url:
                        target_dir = os.path.join(BASE_PATH, subj, "oficiale", prof)
                        os.makedirs(target_dir, exist_ok=True)
                        sub_path = os.path.join(target_dir, f"Subiect_{subj}_{year}.pdf")
                        bar_path = os.path.join(target_dir, f"Barem_{subj}_{year}.pdf")
                        final_path = os.path.join(target_dir, f"BAC_{subj.capitalize()}_{year}.pdf")
                        print(f"    Downloading {subj} {year} {prof}...")
                        if download_pdf(sub_url, sub_path) and download_pdf(bar_url, bar_path):
                            if merge_pdfs(sub_path, bar_path, final_path):
                                print(f"    Success: {final_path}")
                                if os.path.exists(sub_path): os.remove(sub_path)
                                if os.path.exists(bar_path): os.remove(bar_path)
                            else:
                                print(f"    Merge failed for {subj} {year}")
                                if os.path.exists(sub_path): os.remove(sub_path)
                                if os.path.exists(bar_path): os.remove(bar_path)
                    else:
                        print(f"    Could not find main exam links for {subj} {year} {prof} on {year_url}")
                except Exception as e:
                    print(f"    Error processing {year_url}: {e}")

if __name__ == "__main__":
    main()
