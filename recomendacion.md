# 📚 Sistema de Recomendación Basado en Contenido – Plataforma de Libros

Este documento describe el **contexto teórico y matemático** de un sistema de recomendación basado en contenido, aplicado a una **plataforma de venta y descubrimiento de libros**, que incluye formatos físicos, eBooks y audiolibros.

---

## 🎯 Contexto del Sistema

El sistema tiene como objetivo recomendar **libros** a los usuarios según sus **preferencias previas** y las **características de los libros disponibles**.

Por ejemplo:  
> Si un usuario ha leído o comprado *“Cien años de soledad”*, el sistema le recomendará **otros libros similares** como *“Pedro Páramo”* o *“La casa de los espíritus”*, en función de los géneros, temas y estilo literario.

---

## 🧩 Componentes Principales

### 1. Perfil del Usuario
Representa las preferencias del usuario, construidas a partir de los libros que ha leído, comprado o valorado positivamente.

**Ejemplo de atributos:**
- Géneros preferidos: Realismo mágico, drama, historia  
- Idiomas de lectura: Español, inglés  
- Formatos preferidos: eBook, audiolibro  
- Autores frecuentes  
- Valoración promedio de libros leídos

---

### 2. Perfil del Libro
Representa los atributos que definen el contenido y las características de cada libro.

**Ejemplo:**
| Atributo | Valor |
|-----------|--------|
| Título | Cien años de soledad |
| Autor | Gabriel García Márquez |
| Género | Realismo mágico |
| Palabras clave | Familia, memoria, soledad |
| Año de publicación | 1967 |
| Idioma | Español |
| Formato | Físico / eBook / Audiolibro |
| Valoración promedio | 4.8 ⭐ |

---

## ⚙️ Etapas del Sistema de Recomendación

### **1️⃣ Extracción de características**
Se analizan los libros y se extraen sus principales atributos (numéricos y categóricos).

### **2️⃣ Modelado de perfiles**
Los atributos se convierten en **vectores**:
- Atributos **numéricos o continuos** (año, valoración promedio)
- Atributos **binarios o categóricos** (género, idioma, formato, temas)

### **3️⃣ Cálculo de similitud**
Se calculan los valores de similitud entre el perfil del usuario y cada libro usando dos métodos:  
**Similitud del Coseno** y **Similitud de Jaccard**.

---

## 🧮 Fórmulas Matemáticas

### **1. Similitud del Coseno**
Mide la semejanza entre dos vectores numéricos.  
Ideal para atributos **continuos o cuantitativos** (valoración, año de publicación, popularidad).

\[
\text{Similitud}_{\text{Coseno}} = \frac{A \cdot B}{\|A\| \|B\|}
\]

Donde:  
- \( A \): vector del usuario  
- \( B \): vector del libro  
- \( A \cdot B \): producto punto  
- \( \|A\|, \|B\| \): magnitudes de los vectores  

**Ejemplo:**  
\[
A = [0.8, 0.9, 1.0], \quad B = [0.7, 0.85, 0.9]
\]  
\[
\text{Similitud}_{\text{Coseno}} = \frac{2.225}{1.565 \times 1.433} = 0.993
\]

✅ Resultado: **0.99 → Muy alta similitud**

---

### **2. Similitud de Jaccard**
Mide la proporción de atributos **categóricos o binarios** compartidos entre el usuario y el libro.

\[
\text{Similitud}_{\text{Jaccard}} = \frac{|A \cap B|}{|A \cup B|}
\]

Donde:  
- \( |A \cap B| \): número de atributos comunes  
- \( |A \cup B| \): número total de atributos  

**Ejemplo:**
| Atributo | Usuario | Libro |
|-----------|----------|--------|
| Género | Realismo mágico | Realismo mágico |
| Idioma | Español | Español |
| Formato | Audiolibro | eBook |
| Temas | Familia, Soledad | Soledad, Amor |

\[
|A \cap B| = 2, \quad |A \cup B| = 4
\]  
\[
\text{Similitud}_{\text{Jaccard}} = \frac{2}{4} = 0.5
\]

✅ Resultado: **0.5 → Similitud media**

---

### **3. Combinación de ambas métricas**

La similitud total se obtiene combinando ambos métodos con **pesos α y β**, que representan la importancia relativa de los atributos **numéricos** y **categóricos**.

\[
\text{Similitud Total} = \alpha \times \text{Similitud}_{\text{Coseno}} + \beta \times \text{Similitud}_{\text{Jaccard}}
\]  
\[
\alpha + \beta = 1
\]

**Valores recomendados para este sistema:**  
\[
\alpha = 0.7 \quad (\text{atributos numéricos o textuales})
\]  
\[
\beta = 0.3 \quad (\text{atributos categóricos o binarios})
\]

---

### **Ejemplo combinado**

| Libro | Coseno | Jaccard | Total (0.7×Cos + 0.3×Jac) | Resultado |
|----------|---------|----------|----------------|------------|
| Libro A | 0.99 | 0.60 | 0.87 | ✅ Muy recomendado |
| Libro B | 0.75 | 0.80 | 0.76 | 👍 Recomendable |
| Libro C | 0.50 | 0.40 | 0.46 | ⚪ Poco relevante |

---

## 📈 Interpretación

- Los **libros con mayor similitud total** se muestran primero como recomendación.  
- Los pesos **α y β** se pueden ajustar según el comportamiento del usuario:  
  - Si prioriza **valoración o año**, aumentar α.  
  - Si prioriza **género o idioma**, aumentar β.  

---

## 🧠 Beneficios del Sistema

- **Personalización real:** Cada usuario recibe recomendaciones basadas en sus gustos literarios.  
- **Escalabilidad:** Permite agregar nuevos atributos (autor, editorial, estilo) sin modificar la estructura base.  
- **Aplicable a múltiples formatos:** Funciona igual para libros físicos, digitales o audiolibros.  
- **Transparencia:** El usuario puede entender por qué se le recomienda un libro.  

---

> 📘 **Próximo paso:** Implementar las funciones `calculateCosineSimilarity`, `calculateJaccardSimilarity` y `calculateTotalSimilarity` dentro del módulo `recomendaciones` en NestJS.
