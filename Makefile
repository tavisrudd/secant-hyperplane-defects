export SOURCE_DATE_EPOCH = 1788739200
export FORCE_SOURCE_DATE = 1

# toolchain/ holds only the flake files, so Nix does not copy the paper into its store.
TEXSHELL ?= nix develop 'path:./toolchain\#manuscript' --command
LATEXMK ?= $(TEXSHELL) latexmk
LATEXMK_FLAGS ?= -xelatex -interaction=nonstopmode -halt-on-error
PYTHON ?= nix shell nixpkgs\#python3 -c python3
SOURCE := secant_hyperplane_defects.tex
JOBNAME := secant_hyperplane_defects

.PHONY: all check evidence manuscript warnings clean distclean

all: manuscript

check: evidence manuscript warnings

evidence:
	$(PYTHON) verification/check_secant_hyperplane_defects.py check

manuscript: $(SOURCE) sections/*.tex
	$(LATEXMK) $(LATEXMK_FLAGS) -jobname=$(JOBNAME) $(SOURCE)

warnings: manuscript
	@if grep -En 'Overfull|Underfull|LaTeX Warning|Package .* Warning|undefined references|Citation .* undefined' $(JOBNAME).log; then \
		exit 1; \
	fi

clean:
	$(LATEXMK) -c -jobname=$(JOBNAME) $(SOURCE)

distclean:
	$(LATEXMK) -C -jobname=$(JOBNAME) $(SOURCE)
