# 🔧 OficinaTrack — "Seu carro sob vigilância, do orçamento à entrega"

> **Trabalho Final da Disciplina de Programação para Dispositivos Móveis**  
> **Módulo 3: Extensão Curricularizada — Projeto Vitrine do Bairro**  
> **Grupo 3: OficinaTrack**

---

## 📋 1. Contexto e Problema Real da Comunidade

A universidade tem um papel fundamental na integração com a sociedade através da **Extensão Universitária**. O projeto **OficinaTrack** nasceu da imersão em campo com o comércio local, focando especificamente nas dores da **Oficina do Carlos**, mecânica tradicional do bairro.

### 👤 Persona: Seu Carlos (52 anos)
* **Perfil:** Mecânico experiente e proprietário da Oficina do Carlos há mais de 25 anos.
* **Citação Real:**  
  > *"Eu quero só mexer no carro, não ficar no telefone explicando a mesma coisa pra dez pessoas diferentes. Se o cliente pudesse ver onde tá o carro dele, me deixava em paz."*
* **Dores Críticas Identificadas:**
  1. **Interrupções constantes:** Recebe mais de 20 ligações por dia com clientes perguntando *"como tá meu carro?"*.
  2. **Orçamentos em papel:** Valores e anotações perdidas gerando atrito e prejuízo.
  3. **Desconfiança dos clientes:** Dificuldade em comprovar peças com defeito trocadas sem evidências visuais.
  4. **Tempo escasso:** Não tem tempo para gerenciar softwares complicados.

---

## 💡 2. A Solução (OficinaTrack MVP)

O **OficinaTrack** é um aplicativo mobile que conecta o Seu Carlos aos donos dos veículos em tempo real:
* **Atualização de Status em 3 Toques:** Seu Carlos muda a etapa do reparo e o cliente é notificado instantaneamente, eliminando 70% das ligações telefônicas.
* **Fluxo de 5 Etapas do Reparo:**
  $$\text{Recebido} \longrightarrow \text{Orçando} \longrightarrow \text{Aguardando Peça} \longrightarrow \text{Em Reparo} \longrightarrow \text{Pronto}$$
* **Orçamento Digital:** Discriminação de peças de reposição e mão de obra, permitindo ao cliente aprovar ou recusar direto no app.
* **Fotos Comprobatórias:** Registro fotográfico da entrada do carro e das peças defeituosas com a câmera/galeria.
* **Dois Perfis no Mesmo App com Autenticação e Privacidade:**
  * **Modo Mecânico:** Protegido por PIN (**`12345`**). Acesso completo à oficina, todos os carros do pátio, cadastro < 1 min, atualização rápida de status e criação de orçamento.
  * **Modo Cliente:** Login com e-mail e senha + opção de cadastro. Cada cliente visualiza **estritamente apenas os seus próprios carros**. Acompanha a linha do tempo visual, galeria de fotos de peças quebradas e aprova orçamentos.

---

## 👥 Contas de Teste Pré-Configuradas

| Perfil | Nome | Acesso / E-mail | Senha / PIN | Carro Vinculado |
| :--- | :--- | :--- | :--- | :--- |
| **Mecânico** | Seu Carlos | *Área do Mecânico* | **`12345`** (PIN) | *Acesso a todos os veículos da oficina* |
| **Cliente 1** | Roberto Silva | `roberto@gmail.com` | `123456` | **Volkswagen Gol 1.6 MSI** (`ABC-1234`) |
| **Cliente 2** | Marcos Oliveira | `marcos@gmail.com` | `123456` | **Fiat Strada 1.4** (`DEF-5678`) |
| **Cliente 3** | Camila Ramos | `camila@gmail.com` | `123456` | **Toyota Corolla 2.0** (`GHI-9012`) |
| **Cliente 4** | Fernando Souza | `fernando@gmail.com` | `123456` | **Honda Civic 2.0** (`JKL-3456`) |

---

## 🎨 3. Design Front-End & Identidade Visual

A interface do aplicativo foi concebida inspirando-se em aplicações automotivas modernas de alta performance:
* **Onboarding Noturno & Automotivo:** Fotografia automotiva em alta definição, contrastes elegantes, tipografia marcante e botão de ação azul elétrico (`#1E6FFB`).
* **Seleção de Perfil Clean:** Telas claras, cards bem definidos e botões em formato pill com toques confortáveis (acessíveis e objetivos).
* **Dashboard com Filtros Rápidos:** Barra de busca com filtros, banners dinâmicos no topo, seletores circulares de categorias/status e cards com sombra suave (`elevation: 3`).
* **Detalhes do Veículo em Abas:** Abas deslizantes (*"Linha do Tempo"*, *"Fotos & Peças"* e *"Orçamento"*), com stepper visual de progresso e barra inferior com ações prioritárias em destaque.

---

## 🛠️ 4. Stack Tecnológico

* **Framework:** React Native (Expo SDK 58)
* **Linguagem:** TypeScript
* **Navegação:** `@react-navigation/native` (Native Stack + Bottom Tabs)
* **Backend & Banco de Dados:** Firebase Firestore + Firebase Storage + Fallback transparente em `@react-native-async-storage/async-storage` para funcionamento offline
* **Imagens:** `expo-image-picker`
* **Arquitetura:** Componentes reutilizáveis, Custom Hooks (`useVehicles`, `useAuth`) e Camada de Serviços desacoplada

---

## 📁 5. Estrutura de Pastas

```text
oficina-track/
├── App.tsx                    # Ponto de entrada com Providers
├── package.json
├── tsconfig.json
└── src/
    ├── components/            # Componentes reutilizáveis
    │   ├── VehicleCard.tsx    # Card do veículo na lista
    │   ├── StatusBadge.tsx    # Badge colorido por status
    │   ├── BudgetItem.tsx     # Item do orçamento (peça/serviço)
    │   ├── Header.tsx         # Top bar com avatar, busca e notificações
    │   └── LargeButton.tsx    # Botão de alta acessibilidade
    ├── screens/               # Telas da aplicação
    │   ├── OnboardingScreen.tsx    # Carrossel automotivo
    │   ├── AuthScreen.tsx          # Login e seleção Mecânico vs Cliente
    │   ├── VehicleListScreen.tsx   # Dashboard e listagem com filtros
    │   ├── VehicleDetailsScreen.tsx# Detalhes, stepper de status e fotos
    │   ├── AddVehicleScreen.tsx    # Entrada rápida de veículo (< 1 min)
    │   ├── UpdateStatusScreen.tsx  # Atualização de status em 3 toques
    │   ├── BudgetScreen.tsx        # Criação e envio de orçamento digital
    │   └── ProfileScreen.tsx       # Perfil do usuário e dados da oficina
    ├── services/              # Serviços de dados e infraestrutura
    │   ├── firebaseConfig.ts       # Conexão com Firebase
    │   ├── firestoreService.ts     # CRUD de veículos, status e orçamentos
    │   ├── storageService.ts       # Captura de fotos (câmera/galeria)
    │   └── notificationService.ts  # Central de notificações de status
    ├── context/               # Gerenciamento de estado global
    │   └── AuthContext.tsx         # Autenticação e alternância de perfis
    ├── hooks/                 # Custom Hooks
    │   └── useVehicles.ts          # Sincronização reativa e filtros
    ├── navigation/            # Roteamento
    │   └── AppNavigator.tsx        # Stack Navigator e Bottom Tabs
    ├── theme/                 # Design System
    │   └── colors.ts               # Paleta de cores e espaçamentos
    └── types/                 # Interfaces TypeScript
        └── index.ts                # Modelos de dados
```

---

## 🚀 6. Como Rodar o Aplicativo

### Pré-requisitos
* Node.js instalado (v18+)
* Aplicativo **Expo Go** instalado no seu celular Android ou iOS (ou emulador configurado)

### Passo a Passo
1. Abra o terminal na pasta do projeto:
   ```bash
   cd C:\Users\USER\Desktop\oficina-track
   ```
2. Instale as dependências (já instaladas):
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento do Expo:
   ```bash
   npx expo start
   ```
4. Aponte a câmera do seu celular para o QR Code exibido no terminal para abrir no **Expo Go** (ou pressione `w` para abrir a versão Web no navegador).

---

## 🎤 7. Roteiro de Demonstração (Demo Day - Aula 15)

1. **Abertura (1 min):** Apresentar a Oficina do Carlos e a dor das 20 ligações/dia.
2. **Onboarding & Auth (1 min):** Mostrar a identidade visual automotiva e alternar entre **Mecânico** e **Cliente**.
3. **Visão do Mecânico (Seu Carlos):**
   * Mostrar os carros no pátio filtrados por etapa.
   * Cadastrar um novo veículo com foto tirada na hora em menos de 1 minuto.
   * Fazer a **Atualização de Status em 3 Toques** e lançar um orçamento digital com pastilha e mão de obra.
4. **Visão do Cliente (Roberto Silva):**
   * Mostrar a notificação em tempo real chegando para o cliente.
   * Abrir o carro, ver as fotos das peças com defeito e clicar em **"Aprovar Orçamento"**.
5. **Conclusão e Impacto Social (1 min):** Demonstrar a redução de retrabalho para o comerciante local e a transparência para a comunidade.
