import FamilyControls
import ManagedSettings
import SwiftUI

struct ContentView: View {
    @State private var selection: FamilyActivitySelection
    @State private var isAuthorized = false
    @State private var isPickerPresented = false
    @State private var errorMessage = ""
    @State private var isShowingError = false
    @AppStorage("isShieldEnabled") private var isShieldEnabled = false
    @AppStorage("savedSelection") private var savedSelectionData = Data()

    private let settingsStore = ManagedSettingsStore()

    init() {
        let data = UserDefaults.standard.data(forKey: "savedSelection") ?? Data()
        let savedSelection = try? PropertyListDecoder().decode(FamilyActivitySelection.self, from: data)
        _selection = State(initialValue: savedSelection ?? FamilyActivitySelection())
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Oudertoestemming") {
                    Label(
                        isAuthorized ? "Toestemming is actief" : "Toestemming is nog niet gegeven",
                        systemImage: isAuthorized ? "checkmark.shield.fill" : "hand.raised.fill"
                    )

                    Button("Vraag oudertoestemming aan") {
                        Task {
                            await requestAuthorization()
                        }
                    }
                    .disabled(isAuthorized)
                }

                Section("Apps kiezen") {
                    Button("Kies apps om te blokkeren") {
                        isPickerPresented = true
                    }
                    .disabled(!isAuthorized)

                    Text("\(selection.applicationTokens.count) apps geselecteerd")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }

                Section("Blokkering") {
                    Button(isShieldEnabled ? "Geselecteerde apps vrijgeven" : "Geselecteerde apps blokkeren") {
                        setShieldEnabled(!isShieldEnabled)
                    }
                    .disabled(!isAuthorized || selection.applicationTokens.isEmpty)

                    Text(isShieldEnabled
                         ? "De geselecteerde apps worden door iPadOS afgeschermd."
                         : "De blokkering blijft actief totdat je de apps hier vrijgeeft.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }

                Section {
                    Text("Dit is een technische proef, geen kindbestendige oudercontrole: de blokkering kan vanuit deze testapp worden opgeheven. Apple moet ook het Family Controls-entitlement goedkeuren.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Leer eerst")
            .familyActivityPicker(isPresented: $isPickerPresented, selection: $selection)
            .onChange(of: selection) { newSelection in
                saveSelection(newSelection)
            }
            .task {
                isAuthorized = AuthorizationCenter.shared.authorizationStatus == .approved
            }
            .alert("Er ging iets mis", isPresented: $isShowingError) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(errorMessage)
            }
        }
    }

    @MainActor
    private func requestAuthorization() async {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .child)
            isAuthorized = AuthorizationCenter.shared.authorizationStatus == .approved
        } catch {
            showError("Oudertoestemming aanvragen is niet gelukt: \(error.localizedDescription)")
        }
    }

    private func saveSelection(_ newSelection: FamilyActivitySelection) {
        do {
            savedSelectionData = try PropertyListEncoder().encode(newSelection)
        } catch {
            showError("De appselectie kon niet worden opgeslagen: \(error.localizedDescription)")
        }
    }

    private func setShieldEnabled(_ enabled: Bool) {
        guard isAuthorized else {
            showError("Geef eerst oudertoestemming.")
            return
        }

        guard !selection.applicationTokens.isEmpty else {
            showError("Kies eerst minstens één app.")
            return
        }

        settingsStore.shield.applications = enabled ? selection.applicationTokens : nil
        isShieldEnabled = enabled
    }

    private func showError(_ message: String) {
        errorMessage = message
        isShowingError = true
    }
}
