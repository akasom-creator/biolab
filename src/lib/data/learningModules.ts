import { LearningModule } from '@/src/types/biolab';

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'mol-dna-structure',
    subject: 'Molecular Biology',
    title: 'DNA Structure & Double-Helix Geometry',
    subtitle: 'Antiparallel strands, phosphodiester backbone, and Watson–Crick base pairing',
    difficulty: 'Foundational',
    estimatedMinutes: 12,
    introduction:
      'Deoxyribonucleic acid (DNA) stores genetic information in an antiparallel double helix stabilized by hydrogen bonds between complementary purine and pyrimidine bases and hydrophobic base-stacking interactions.',
    objectives: [
      'Distinguish the 5′-phosphate to 3′-hydroxyl polarity of antiparallel DNA strands.',
      'Explain why A pairs with T (2 hydrogen bonds) and G pairs with C (3 hydrogen bonds).',
      'Relate negative phosphate charge density to agarose gel electrophoresis migration.',
    ],
    explanationSections: [
      {
        heading: 'Sugar–Phosphate Backbone & Polarity',
        body: 'Nucleotides link via 3′,5′-phosphodiester bonds. Because each phosphate carries a -1 charge at physiological and electrophoresis buffer pH (~8.0), DNA possesses a uniform negative charge-to-mass ratio, enabling size-dependent electrophoretic separation.',
      },
      {
        heading: 'Complementary Base Pairing & Thermal Stability',
        body: 'Guanine–cytosine pairs form three hydrogen bonds whereas adenine–thymine pairs form two. Consequently, GC-rich helices exhibit higher melting temperatures (Tm) and require greater thermal energy during PCR denaturation.',
        formula: 'Tm ≈ 2(A + T) + 4(G + C) °C (short oligonucleotides)',
      },
    ],
    terminology: [
      {
        term: 'Antiparallel',
        definition: 'Orientation where one strand runs 5′→3′ while its partner runs 3′→5′.',
      },
      {
        term: 'Palindromic Sequence',
        definition:
          'A duplex sequence that reads identically 5′→3′ on both strands (e.g., 5′-GAATTC-3′), common in Type II restriction sites.',
      },
      {
        term: 'Chargaff’s Rules',
        definition: 'In double-stranded DNA, molar percentages satisfy [A] = [T] and [G] = [C].',
      },
    ],
    applications: [
      'Designing PCR primers with balanced GC content and matched melting temperatures.',
      'Predicting oligonucleotide probe hybridization stringency in Southern blotting.',
    ],
    linkedExperiment: 'dna-fingerprinting',
    interactiveVisualizationType: 'dna-helix',
    assessment: [
      {
        id: 'dna-q1',
        prompt: 'Why does double-stranded DNA migrate toward the positive anode during agarose gel electrophoresis?',
        options: [
          'Nitrogenous bases carry a net positive charge at pH 8.0',
          'The repeating phosphate groups in the sugar-phosphate backbone carry a net negative charge',
          'Hydrogen bonds attract water dipoles toward the anode',
          'Larger fragments carry a stronger negative charge density than smaller fragments',
        ],
        correctIndex: 1,
        explanation:
          'Each phosphodiester linkage contributes one negatively charged phosphate group at neutral/alkaline buffer pH, giving DNA a uniform negative charge-to-mass ratio.',
      },
      {
        id: 'dna-q2',
        prompt: 'What is the complementary sequence (written 5′→3′) to 5′-GAATTC-3′?',
        options: ['5′-CTTAAG-3′', '5′-GAATTC-3′', '5′-CUUAAG-3′', '5′-AGTCGA-3′'],
        correctIndex: 1,
        explanation:
          '5′-GAATTC-3′ is a palindrome: its complement read 3′→5′ is 3′-CTTAAG-5′, which reads 5′-GAATTC-3′ in the 5′→3′ direction.',
      },
    ],
  },
  {
    id: 'mol-restriction-southern',
    subject: 'Molecular Biology',
    title: 'Restriction Digestion, Electrophoresis & Southern Blotting',
    subtitle: 'From enzymatic cleavage to membrane transfer and sequence-specific probe detection',
    difficulty: 'Intermediate',
    estimatedMinutes: 18,
    introduction:
      'Classical RFLP DNA fingerprinting combines Type II restriction endonucleases, agarose gel electrophoresis, and Southern blot hybridization to resolve sequence polymorphisms across genomes.',
    objectives: [
      'Predict fragment counts and sizes from palindromic restriction enzyme recognition sequences.',
      'Explain the inverse logarithmic relationship between fragment length and agarose gel migration.',
      'Contrast classical RFLP/Southern blotting with modern PCR-based STR forensic profiling.',
    ],
    explanationSections: [
      {
        heading: 'Type II Restriction Endonucleases',
        body: 'Enzymes such as EcoRI (5′-G|AATTC-3′), HindIII (5′-A|AGCTT-3′), and BamHI (5′-G|GATCC-3′) recognize 6-bp palindromic motifs and hydrolyze phosphodiester bonds cleanly. Single-nucleotide variants inside a recognition site abolish cleavage, producing longer restriction fragments.',
      },
      {
        heading: 'Gel Mobility & Membrane Hybridization',
        body: 'Smaller DNA fragments navigate agarose pores faster, migrating roughly linearly with −log10(bp). Following alkaline denaturation to single strands, DNA is capillary-transferred onto a nylon or nitrocellulose membrane and probed with labeled complementary oligonucleotides.',
        formula: 'Mobility μ ∝ −b · log₁₀(Length in bp)',
      },
    ],
    terminology: [
      {
        term: 'RFLP',
        definition:
          'Restriction Fragment Length Polymorphism — variation in restriction fragment sizes caused by SNVs or insertions/deletions.',
      },
      {
        term: 'Stringent Wash',
        definition:
          'Post-hybridization wash at controlled salt and temperature to remove mismatched or unbound probe.',
      },
      {
        term: 'STR Analysis',
        definition:
          'Modern forensic standard amplifying short tandem repeats via multiplex PCR and capillary electrophoresis rather than Southern blotting.',
      },
    ],
    applications: [
      'Confirming recombinant plasmid constructs via diagnostic restriction digests.',
      'Detecting gene copy-number variants and large structural rearrangements.',
    ],
    linkedExperiment: 'dna-fingerprinting',
    interactiveVisualizationType: 'gel-separation',
    assessment: [
      {
        id: 'rflp-q1',
        prompt: 'If a single-nucleotide mutation destroys one internal EcoRI site on a linear DNA molecule, how does the banding pattern change?',
        options: [
          'Two smaller bands merge into one larger band equal to their combined length',
          'All fragments migrate faster toward the cathode',
          'An extra low-molecular-weight band appears',
          'The probe fails to bind anywhere on the membrane',
        ],
        correctIndex: 0,
        explanation:
          'Eliminating a cleavage site prevents cutting between two adjacent fragments, fusing them into a single higher-molecular-weight fragment.',
      },
      {
        id: 'rflp-q2',
        prompt: 'Why must DNA be denatured into single strands before hybridization in Southern blotting?',
        options: [
          'Double-stranded DNA cannot pass through agarose pores',
          'Single strands expose unpaired bases so the labeled probe can form complementary Watson–Crick hydrogen bonds',
          'Alkaline denaturation increases DNA molecular weight',
          'Restriction enzymes only cut single-stranded DNA',
        ],
        correctIndex: 1,
        explanation:
          'Hybridization relies on hydrogen bonding between the labeled single-stranded probe and exposed complementary target bases immobilized on the membrane.',
      },
    ],
  },
  {
    id: 'mol-pcr-amplification',
    subject: 'Molecular Biology',
    title: 'Polymerase Chain Reaction (PCR) & Thermal Cycling',
    subtitle: 'Exponential target amplification via denaturation, primer annealing, and extension',
    difficulty: 'Foundational',
    estimatedMinutes: 15,
    introduction:
      'PCR selectively amplifies a specific DNA segment by several orders of magnitude using repeated cycles of thermal denaturation, primer annealing, and thermostable DNA polymerase extension.',
    objectives: [
      'Identify the physical role of 94–98°C denaturation, primer-specific annealing, and 72°C extension.',
      'Apply the idealized amplification equation N = N₀ × 2ⁿ and explain why real reactions plateau.',
      'Evaluate how annealing temperature balances amplification yield and specificity.',
    ],
    explanationSections: [
      {
        heading: 'Three-Step Thermal Cycle',
        body: 'High heat (94–98°C) melts hydrogen bonds between duplex strands. Cooling to 50–65°C permits forward and reverse primers to anneal to flanking sequences. At ~72°C, Taq DNA polymerase extends primers 5′→3′ using dNTPs and Mg²⁺ cofactor.',
      },
      {
        heading: 'Ideal Exponential Growth vs. Plateau Effect',
        body: 'With 100% doubling efficiency, target copies scale as N = N₀ × 2ⁿ. In physical tubes, dNTP depletion, primer consumption, product re-annealing, and gradual enzyme decay cause amplification efficiency to drop after ~28–32 cycles.',
        formula: 'N = N₀ × 2ⁿ (idealized)  |  N = N₀ × (1 + E)ⁿ (efficiency E ≤ 1)',
      },
    ],
    terminology: [
      {
        term: 'Taq Polymerase',
        definition:
          'Thermostable DNA polymerase from Thermus aquaticus that survives 95°C denaturation cycles.',
      },
      {
        term: 'Annealing Temperature (Ta)',
        definition:
          'Typically set 3–5°C below the lower primer Tm to maximize specificity without losing binding stability.',
      },
    ],
    applications: [
      'Infectious disease diagnostics (RT-PCR / qPCR).',
      'Site-directed mutagenesis, cloning, and forensic STR amplification.',
    ],
    linkedExperiment: 'pcr',
    interactiveVisualizationType: 'pcr-cycling',
    assessment: [
      {
        id: 'pcr-q1',
        prompt: 'Starting with 10 target DNA molecules under idealized 100% efficiency, how many target molecules exist after 10 cycles?',
        options: ['100 molecules', '1,024 molecules', '10,240 molecules', '20,480 molecules'],
        correctIndex: 2,
        explanation: 'Using N = N₀ × 2ⁿ = 10 × 2¹⁰ = 10 × 1,024 = 10,240 molecules.',
      },
    ],
  },
  {
    id: 'bio-enzymes-kinetics',
    subject: 'Biochemistry',
    title: 'Enzymes, Michaelis–Menten Kinetics & Inhibition',
    subtitle: 'Catalytic turnover, Vmax, Km, temperature/pH effects, and reversible inhibitors',
    difficulty: 'Intermediate',
    estimatedMinutes: 18,
    introduction:
      'Enzymes accelerate biochemical reactions by stabilizing the transition state and lowering activation energy without shifting reaction equilibrium.',
    objectives: [
      'Interpret Vmax and Km directly from Michaelis–Menten hyperbolic curves.',
      'Explain how temperature denaturation and pH ionization alter catalytic velocity.',
      'Distinguish competitive, pure noncompetitive, and uncompetitive inhibition via apparent Km and Vmax.',
    ],
    explanationSections: [
      {
        heading: 'Michaelis–Menten Steady-State Model',
        body: 'Under the quasi-steady-state assumption where [ES] remains constant and initial velocity v₀ is measured before product accumulates, reaction velocity follows a rectangular hyperbola approaching Vmax asymptotically as [S] >> Km.',
        formula: 'v = (Vmax × [S]) / (Km + [S])',
      },
      {
        heading: 'Reversible Inhibition Modes',
        body: 'Competitive inhibitors bind the free enzyme active site (increasing apparent Km, unchanged Vmax). Pure noncompetitive inhibitors bind an allosteric site on E and ES equally (lowering apparent Vmax, unchanged Km). Uncompetitive inhibitors bind only ES (lowering both apparent Vmax and Km).',
      },
    ],
    terminology: [
      {
        term: 'Michaelis Constant (Km)',
        definition: 'Substrate concentration at which initial reaction velocity equals Vmax / 2.',
      },
      {
        term: 'Lineweaver–Burk Plot',
        definition:
          'Double-reciprocal plot of 1/v versus 1/[S] linearizing kinetics with y-intercept 1/Vmax and x-intercept −1/Km.',
      },
    ],
    applications: [
      'Rational drug design targeting enzyme active or allosteric sites.',
      'Optimizing industrial biocatalysts and clinical diagnostic assays.',
    ],
    linkedExperiment: 'enzyme-kinetics',
    interactiveVisualizationType: 'enzyme-curve',
    assessment: [
      {
        id: 'enz-q1',
        prompt: 'Adding a pure competitive inhibitor to an enzyme assay causes which kinetic change?',
        options: [
          'Apparent Km increases while Vmax remains unchanged',
          'Apparent Vmax decreases while Km remains unchanged',
          'Both apparent Km and Vmax decrease proportionally',
          'Apparent Km decreases while Vmax increases',
        ],
        correctIndex: 0,
        explanation:
          'Excess substrate can outcompete a competitive inhibitor for the active site, so true Vmax is still reached at high [S], while more substrate is needed to reach half-maximal velocity (higher apparent Km).',
      },
    ],
  },
  {
    id: 'bio-macromolecules',
    subject: 'Biochemistry',
    title: 'Proteins, Carbohydrates, Lipids & Biochemical Tests',
    subtitle: 'Structural macromolecules and classical colorimetric identification assays',
    difficulty: 'Foundational',
    estimatedMinutes: 14,
    introduction:
      'Cellular biochemistry relies on four macromolecular classes—proteins, carbohydrates, lipids, and nucleic acids—each identifiable through specific functional-group reactions.',
    objectives: [
      'Connect amino acid R-group chemistry to protein folding and active-site catalysis.',
      'Differentiate reducing sugars, polysaccharides, and neutral lipids.',
      'Select appropriate biochemical assays (Biuret, Benedict’s, Iodine, Sudan IV) for unknown samples.',
    ],
    explanationSections: [
      {
        heading: 'Proteins & Polypeptide Folding',
        body: 'Twenty canonical amino acids link via peptide bonds. Hydrophobic collapse, hydrogen bonding (α-helices and β-sheets), and disulfide bridges fold polypeptides into functional tertiary and quaternary structures.',
      },
      {
        heading: 'Biochemical Identification Tests',
        body: 'Biuret reagent complexes with peptide bonds to yield violet (540 nm) in proteins. Benedict’s Cu²⁺ ions reduce to brick-red Cu₂O in the presence of reducing sugars. Iodine forms a blue-black inclusion complex with amylose helices.',
      },
    ],
    terminology: [
      {
        term: 'Peptide Bond',
        definition: 'Planar amide linkage formed by condensation between an α-carboxyl and α-amino group.',
      },
      {
        term: 'Reducing Sugar',
        definition: 'A carbohydrate possessing a free aldehyde or ketone group capable of reducing Cu²⁺.',
      },
    ],
    applications: [
      'Quantifying total protein concentration via Bradford or Biuret spectrophotometry.',
      'Clinical urinalysis screening for glucose and proteinuria.',
    ],
    interactiveVisualizationType: 'enzyme-curve',
    assessment: [
      {
        id: 'mac-q1',
        prompt: 'Which reagent specifically detects peptide bonds in proteins by forming a violet Cu²⁺ coordination complex?',
        options: ['Benedict’s reagent', 'Biuret reagent', 'Lugol’s iodine', 'Sudan IV'],
        correctIndex: 1,
        explanation:
          'Biuret reagent (alkaline CuSO₄) coordinates with four to six peptide nitrogens to produce a characteristic violet color proportional to protein concentration.',
      },
    ],
  },
  {
    id: 'gen-inheritance-mutations',
    subject: 'Genetics',
    title: 'Genes, Chromosomes, Inheritance & Molecular Mutations',
    subtitle: 'Mendelian segregation, point mutations, and RFLP genotype tracking',
    difficulty: 'Foundational',
    estimatedMinutes: 15,
    introduction:
      'Chromosomes organize hereditary loci into alleles that segregate during meiosis. Point mutations and structural insertions alter both phenotypes and diagnostic DNA restriction profiles.',
    objectives: [
      'Predict offspring genotype and phenotype ratios for monohybrid and codominant crosses.',
      'Classify silent, missense, nonsense, and frameshift mutations.',
      'Explain why RFLP alleles exhibit codominant banding patterns on Southern blots.',
    ],
    explanationSections: [
      {
        heading: 'Allelic Inheritance & Codominance',
        body: 'When two alleles at a locus differ in restriction sites, a heterozygous carrier displays bands from both alleles simultaneously on a Southern blot—a classic example of molecular codominance.',
      },
      {
        heading: 'Sequence Mutations & Restriction Sites',
        body: 'A single base substitution inside a 6-bp restriction site does not always alter an amino acid (it may be silent or intronic), yet it reliably shifts fragment length, making RFLP markers useful for linkage mapping.',
      },
    ],
    terminology: [
      {
        term: 'Codominance',
        definition: 'Expression of both parental alleles simultaneously in a heterozygote.',
      },
      {
        term: 'Missense Mutation',
        definition: 'A nucleotide substitution that alters a codon to specify a different amino acid.',
      },
    ],
    applications: [
      'Tracking inherited genetic variants and pedigree linkage.',
      'Diagnostic carrier screening via PCR-RFLP assays.',
    ],
    linkedExperiment: 'dna-fingerprinting',
    interactiveVisualizationType: 'inheritance-punnett',
    assessment: [
      {
        id: 'gen-q1',
        prompt: 'If a heterozygote carries one allele with an intact EcoRI site (yielding 2.0 kb + 1.5 kb bands) and one allele lacking the site (3.5 kb), what appears on the gel?',
        options: [
          'Only the 3.5 kb band',
          'All three bands: 3.5 kb, 2.0 kb, and 1.5 kb',
          'Only the 2.0 kb band',
          'No DNA migrates into the gel',
        ],
        correctIndex: 1,
        explanation:
          'Molecular markers like RFLPs are codominant: DNA from both homologous chromosomes is digested, revealing fragments from both alleles in the same lane.',
      },
    ],
  },
];
