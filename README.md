# Ingeniería de Sistemas — Apuntes y Malla UNIOR (Plan 2017)

![Portada del repositorio de Ingeniería de Sistemas UNIOR](assets/portad.jpg)

Repositorio académico abierto para la comunidad de estudiantes de **Ingeniería de Sistemas** de la **Universidad Privada de Oruro (UNIOR)**, organizado y compartido por el **Ing. José Luis Choquevilca**.

- Sitio oficial de la carrera: [Ingeniería de Sistemas — UNIOR](https://www.unior.edu.bo/carreras/ingenieria-de-sistemas)
- Acceso libre para estudio, repaso y consulta entre estudiantes de la facultad.

## Resumen del contenido

| Indicador | Cantidad |
| :--- | :---: |
| Asignaturas del plan (1.º a 9.º semestre) | 49 |
| Temas y unidades estructuradas | 295 |
| Archivos reales indexados (PDF, Word, slides, código, BD) | 153 |
| Materias con exámenes, prácticas o guías | 21 |

## Qué incluye la aplicación web

La aplicación está pensada para consultar todo desde computadora o celular sin depender de carpetas desordenadas:

- **Catálogo y buscador profundo (`Ctrl + K`)**: busca por código, materia o conceptos dentro de los temas y salta directo a la unidad que necesitas.
- **Biblioteca central de documentos y prácticas**: todos los 153 archivos en una sola vista, filtrables por categoría (PDF, Word, exámenes y prácticas, presentaciones, código/BD y multimedia) y por semestre.
- **Malla curricular interactiva**: revisa prerrequisitos y qué materias habilita cada asignatura, con simulador de materias aprobadas guardado en tu navegador.
- **Visor de apuntes y autoevaluación**: lectura por unidades con fórmulas matemáticas en KaTeX, bloques de código copiables y preguntas con respuesta desplegable.
- **Guía imprimible y cuaderno personal**: descarga una guía HTML lista para imprimir o guardar en PDF por materia y lleva notas propias en almacenamiento local.
- **Modo claro, modo oscuro y PWA offline**: instálala en tu celular o computadora para repasar incluso con conexión limitada.

## Cómo abrirlo localmente

Con Node.js:

```bash
npm install
npm start
```

Después abre `http://localhost:3000` en tu navegador.

## Cómo aportar apuntes y prácticas

Este archivo crece gracias a los aportes de los mismos estudiantes. Puedes colaborar de dos formas:

### Opción 1: Sin usar Git (la más rápida)
1. Abre un nuevo issue en [GitHub Issues](https://github.com/ByChokeYT/ingenieria-sistemas-unior-2017/issues/new).
2. En el título indica el **código de la materia** (por ejemplo: `INF-100 · Práctica primer parcial`).
3. Arrastra tu PDF, DOCX, PPTX o foto en el comentario y agrega una breve nota de qué tema o gestión es.

### Opción 2: Con Git / Pull Request
1. Haz un fork de este repositorio.
2. Ubica la carpeta de la asignatura (`<semestre> <CODIGO> - <NUM> <Nombre> √`) o créala si aún no existe.
3. Agrega tus apuntes, prácticas o correcciones con nombres claros (por ejemplo `2do-parcial-resuelto.pdf` en vez de `doc1.pdf`).
4. Abre un Pull Request describiendo brevemente el material agregado.

## Estructura principal

```text
.
├── index.html          # Aplicación web principal
├── server.js           # Servidor local Express (puerto 3000)
├── manifest.json       # Configuración PWA instalable
├── sw.js               # Service Worker para soporte offline
├── assets/             # Estilos, scripts, íconos y datos del plan
└── 👨‍🎓 Unior [Univercidad Privada, Oruro] 💹/
    └── <semestre> <CODIGO> - <NUM> <Asignatura> √/
        ├── README.md   # Apuntes de la materia
        └── ...         # Prácticas, PDFs, ejercicios y modelos
```

## Índice de asignaturas (Plan 2017)

| Sem. | Código | Asignatura | Área | Temas | Archivos | Acceso |
| :---: | :---: | :--- | :--- | :---: | :---: | :--- |
| 1.º | `ADM-100` | Administración I | Gestión & Sistemas | 7 | 2 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/1%20ADM%20-%20100%20Administraci%C3%B3n%20I%20%E2%88%9A/README.md) |
| 1.º | `ALF-100` | Álgebra y Lógica Formal | Matemáticas & Ciencias | 6 | 2 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/1%20ALF%20-%20100%20%C3%81lgebra%20y%20L%C3%B3gica%20Formal%20%E2%88%9A/README.md) |
| 1.º | `INF-100` | Informática I | Software & Programación | 6 | 1 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/1%20INF%20-%20100%20Inform%C3%A1tica%20I%20%E2%88%9A/README.md) |
| 1.º | `ING-100` | Inglés I | Idiomas & Metodología | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/1%20ING%20-%20100%20Ingl%C3%A9s%20I%20%E2%88%9A/README.md) |
| 1.º | `ISO-100` | Ingeniería de Sistemas en las Organizaciones | Gestión & Sistemas | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/1%20ISO%20-%20100%20Ingenier%C3%ADa%20de%20Sistemas%20en%20las%20Organizaciones%20%E2%88%9A/README.md) |
| 1.º | `MAT-100` | Cálculo I | Matemáticas & Ciencias | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/1%20MAT%20-%20100%20C%C3%A1lculo%20I%20%E2%88%9A/README.md) |
| 2.º | `ALL-110` | Álgebra Lineal | Matemáticas & Ciencias | 6 | 1 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/2%20ALL%20-%20110%20%C3%81lgebra%20Lineal%20%E2%88%9A/README.md) |
| 2.º | `ARC-110` | Arquitectura Computacional | Redes & Hardware | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/2%20ARC%20-%20110%20Arquitectura%20Computacional%20%E2%88%9A/README.md) |
| 2.º | `INF-110` | Informática II | Software & Programación | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/2%20INF%20-%20110%20Inform%C3%A1tica%20II%20%E2%88%9A/README.md) |
| 2.º | `ING-110` | Inglés II | Idiomas & Metodología | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/2%20ING%20-%20110%20Ingl%C3%A9s%20II%20%E2%88%9A/README.md) |
| 2.º | `MAT-110` | Cálculo II | Matemáticas & Ciencias | 6 | 7 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/2%20MAT%20-%20110%20C%C3%A1lculo%20II%20%E2%88%9A/README.md) |
| 2.º | `MEC-110` | Mecánica Clásica | Matemáticas & Ciencias | 6 | 3 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/2%20MEC%20-%20110%20Mec%C3%A1nica%20Cl%C3%A1sica%20%E2%88%9A/README.md) |
| 3.º | `CBA-120` | Contabilidad Básica | Gestión & Sistemas | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/3%20CBA%20-%20120%20Contabilidad%20B%C3%A1sica%20%E2%88%9A/README.md) |
| 3.º | `ECD-120` | Ecuaciones Diferenciales | Matemáticas & Ciencias | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/3%20ECD%20-%20120%20Ecuaciones%20Diferenciales%20%E2%88%9A/README.md) |
| 3.º | `ELM-120` | Electricidad y Magnetismo | Matemáticas & Ciencias | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/3%20ELM%20-%20120%20Electricidad%20y%20Magnetismo%20%E2%88%9A/README.md) |
| 3.º | `EST-120` | Estadística I | Matemáticas & Ciencias | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/3%20EST%20-%20120%20Estad%C3%ADstica%20I%20%E2%88%9A/README.md) |
| 3.º | `INF-120` | Estructura de Datos | Software & Programación | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/3%20INF%20-%20120%20Estructura%20de%20Datos%20%E2%88%9A/README.md) |
| 3.º | `QUE-120` | Quechua | Idiomas & Metodología | 6 | 1 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/3%20QUE%20-%20120%20Quechua%20%E2%88%9A/README.md) |
| 4.º | `BDD-130` | Bases de Datos I | IA & Tecnologías | 6 | 8 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/4%20BDD%20-%20130%20Bases%20de%20Datos%20I%20%E2%88%9A/README.md) |
| 4.º | `CEL-103` | Circuitos Electrónicos | Redes & Hardware | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/4%20CEL%20-%20103%20Circuitos%20Electr%C3%B3nicos%20%E2%88%9A/README.md) |
| 4.º | `EST-130` | Estadística II | Matemáticas & Ciencias | 6 | 5 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/4%20EST%20-%20130%20Estad%C3%ADstica%20II%20%E2%88%9A/README.md) |
| 4.º | `INF-130` | Lenguajes de Programación | Software & Programación | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/4%20INF%20-%20130%20Lenguajes%20de%20Programaci%C3%B3n%20%E2%88%9A/README.md) |
| 4.º | `INS-130` | Ingeniería de Sistemas I | Gestión & Sistemas | 6 | 3 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/4%20INS%20-%20130%20Ingenier%C3%ADa%20de%20Sistemas%20I%20%E2%88%9A/README.md) |
| 4.º | `SIC-130` | Sistemas Informáticos Contables | Gestión & Sistemas | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/4%20SIC%20-%20130%20Sistemas%20Inform%C3%A1ticos%20Contables%20%E2%88%9A/README.md) |
| 5.º | `BDD-140` | Bases de Datos II | IA & Tecnologías | 6 | 5 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/5%20BDD%20-%20140%20Bases%20de%20Datos%20II%20%E2%88%9A/README.md) |
| 5.º | `DGI-140` | Diseño Gráfico de Interfaz | Software & Programación | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/5%20DGI%20-%20140%20Dise%C3%B1o%20Gr%C3%A1fico%20de%20Interfaz%20%E2%88%9A/README.md) |
| 5.º | `DPW-140` | Diseño de Páginas Web I | Software & Programación | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/5%20DPW%20-%20140%20Dise%C3%B1o%20de%20P%C3%A1ginas%20Web%20I%20%E2%88%9A/README.md) |
| 5.º | `INO-140` | Investigación Operativa I | Gestión & Sistemas | 6 | 24 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/5%20INO%20-%20140%20Investigaci%C3%B3n%20Operativa%20I%20%E2%88%9A/README.md) |
| 5.º | `INS-140` | Ingeniería de Sistemas II | Gestión & Sistemas | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/5%20INS%20-%20140%20Ingenier%C3%ADa%20de%20Sistemas%20II%20%E2%88%9A/README.md) |
| 5.º | `OPT-140` | Optativa I | Redes & Hardware | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/5%20OPT%20-%20140%20Optativa%20I%20%E2%88%9A/README.md) |
| 6.º | `BDD-150` | Bases de Datos III | IA & Tecnologías | 6 | 0 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/6%20BDD%20-%20150%20Bases%20de%20Datos%20III%20%E2%88%9A/README.md) |
| 6.º | `DPW-150` | Diseño de Páginas Web II | Software & Programación | 6 | 28 | [Carpeta y apuntes](./%F0%9F%91%A8%E2%80%8D%F0%9F%8E%93%20Unior%20%5BUnivercidad%20Privada%2C%20Oruro%5D%20%F0%9F%92%B9/6%20DPW%20-%20150%20Dise%C3%B1o%20de%20P%C3%A1ginas%20Web%20II%20%E2%88%9A/README.md) |
| 6.º | `INO-150` | Investigación Operativa II | Gestión & Sistemas | 6 | 0 | Disponible en la app web |
| 6.º | `INS-150` | Ingeniería de Sistemas III | Gestión & Sistemas | 6 | 9 | Disponible en la app web |
| 6.º | `PED-150` | Preparación y Evaluación de Proyectos | Gestión & Sistemas | 6 | 0 | Disponible en la app web |
| 6.º | `SOP-150` | Sistemas Operativos | Redes & Hardware | 6 | 6 | Disponible en la app web |
| 7.º | `ING-160` | Ingeniería de Software | Software & Programación | 6 | 39 | Disponible en la app web |
| 7.º | `LEI-160` | Legislación Informática | Gestión & Sistemas | 6 | 0 | Disponible en la app web |
| 7.º | `OPT-160` | Optativa II | IA & Tecnologías | 6 | 0 | Disponible en la app web |
| 7.º | `RED-160` | Redes de Computadoras I | Redes & Hardware | 6 | 8 | Disponible en la app web |
| 7.º | `SIM-160` | Simulación de Sistemas | IA & Tecnologías | 6 | 0 | Disponible en la app web |
| 7.º | `TEE-160` | Tecnologías Emergentes | IA & Tecnologías | 6 | 1 | Disponible en la app web |
| 8.º | `ASI-170` | Administración de Sistemas de Información | Gestión & Sistemas | 6 | 0 | Disponible en la app web |
| 8.º | `AUT-170` | Auditoría de Sistemas | Gestión & Sistemas | 6 | 0 | Disponible en la app web |
| 8.º | `INT-170` | Inteligencia Artificial | IA & Tecnologías | 6 | 0 | Disponible en la app web |
| 8.º | `MET-170` | Metodología de la Investigación | Idiomas & Metodología | 6 | 0 | Disponible en la app web |
| 8.º | `OPT-170` | Optativa III | IA & Tecnologías | 6 | 0 | Disponible en la app web |
| 8.º | `RED-170` | Redes de Computadoras II | Redes & Hardware | 6 | 0 | Disponible en la app web |
| 9.º | `TG-180` | Taller de Grado | Gestión & Sistemas | 6 | 0 | Disponible en la app web |

---

Repositorio comunitario de apoyo académico — Ingeniería de Sistemas, Universidad Privada de Oruro (UNIOR).
