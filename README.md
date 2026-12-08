# BioLab Interactive

**From Theory to Experimentation.**

BioLab Interactive is an interactive virtual laboratory and scientific learning platform built for Biochemistry, Molecular Biology, and Genetics education (STEM For Tomorrow 2026).

## Implemented Capabilities

1. **DNA Fingerprinting: Restriction Digestion to Southern Blotting** (`src/modules/dna-fingerprinting/DnaFingerprintingLab.tsx`)
   - Deterministic sequence scanning and cleavage for `EcoRI` (`GAATTC`), `HindIII` (`AAGCTT`), `BamHI` (`GGATCC`), and `EcoRV` (`GATATC`).
   - Semi-logarithmic agarose gel electrophoresis mobility model (`src/lib/calculations/dnaEngine.ts`) with DNA ladder standard curve.
   - 6-stage Southern blot capillary transfer & complementary probe hybridization (`Probe α`, `Probe β`).
   - Interactive Three.js 3D B-DNA double helix (`DnaHelix3DViewport.tsx`).

2. **PCR Laboratory: Amplifying DNA** (`src/modules/pcr/PcrAmplificationLab.tsx`)
   - Wallace $T_m$ primer calculation and thermal cycling simulation (`95°C` denaturation, primer annealing, `72°C` extension).
   - Compares idealized amplification ($N = N_0 \cdot 2^n$) against reagent-limited plateau curves.

3. **Enzyme Kinetics: Understanding Reaction Rates** (`src/modules/enzyme-kinetics/EnzymeKineticsLab.tsx`)
   - Steady-state Michaelis–Menten ($v = V_{\max}[S]/(K_m + [S])$) and Lineweaver–Burk plots.
   - Competitive, pure noncompetitive, and uncompetitive inhibition plus thermal/pH activity envelopes.
   - Interactive Three.js 3D active-site catalytic pocket & inhibitor docking visualization (`EnzymeKinetics3DViewport.tsx`).

4. **Curriculum, Calculators & Lab Reports**
   - 6 structured learning modules with interactive visualizations and conceptual assessments.
   - Oligonucleotide $T_m$ and $C_1V_1 = C_2V_2$ dilution calculators.
   - Exportable CSV data tables, JSON session archives, and formatted printable HTML lab reports.

## Database Schema

A complete PostgreSQL / Supabase schema with Row Level Security (RLS) is provided in `supabase/schema.sql`. Anonymous local browser storage works immediately without requiring credentials.
