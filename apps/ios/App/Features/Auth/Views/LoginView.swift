import SwiftUI

struct LoginView: View {
    @State private var viewModel = AuthViewModel()
    @State private var showPassword = false
    @State private var showForgotSheet = false

    var body: some View {
        NavigationStack {
            VStack(spacing: AppTheme.Spacing.xl) {
                Spacer()

                // Title — replace with your logo during the design phase.
                VStack(spacing: AppTheme.Spacing.sm) {
                    Image(systemName: "app.dashed")
                        .font(.system(size: 56))
                        .foregroundStyle(.tint)
                        .accessibilityHidden(true)

                    Text("Welcome")
                        .font(.largeTitle.bold())

                    Text("Sign in to continue")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                // Form
                VStack(spacing: AppTheme.Spacing.lg) {
                    TextField("Email", text: $viewModel.email)
                        .textContentType(.emailAddress)
                        .keyboardType(.emailAddress)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                        .padding()
                        .background(.quaternary)
                        .clipShape(RoundedRectangle(cornerRadius: AppTheme.CornerRadius.md))
                        .accessibilityLabel("Email address")

                    HStack {
                        Group {
                            if showPassword {
                                TextField("Password", text: $viewModel.password)
                            } else {
                                SecureField("Password", text: $viewModel.password)
                            }
                        }
                        .textContentType(.password)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)

                        Button {
                            showPassword.toggle()
                        } label: {
                            Image(systemName: showPassword ? "eye.slash" : "eye")
                                .foregroundStyle(.secondary)
                        }
                        .accessibilityLabel(showPassword ? "Hide password" : "Show password")
                    }
                    .padding()
                    .background(.quaternary)
                    .clipShape(RoundedRectangle(cornerRadius: AppTheme.CornerRadius.md))

                    Button("Forgot password?") {
                        showForgotSheet = true
                    }
                    .font(.subheadline)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                }

                // Error
                if let errorMessage = viewModel.errorMessage {
                    Text(errorMessage)
                        .font(.caption)
                        .foregroundStyle(.red)
                        .multilineTextAlignment(.center)
                }

                // Login Button
                Button {
                    Task { await viewModel.login() }
                } label: {
                    Group {
                        if viewModel.isLoading {
                            ProgressView()
                                .tint(.white)
                        } else {
                            Text("Sign in")
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(viewModel.isFormValid ? Color.accentColor : Color.gray)
                    .foregroundStyle(.white)
                    .clipShape(RoundedRectangle(cornerRadius: AppTheme.CornerRadius.md))
                }
                .disabled(!viewModel.isFormValid || viewModel.isLoading)
                .sensoryFeedback(.success, trigger: AuthManager.shared.isAuthenticated)

                Spacer()
                Spacer()
            }
            .padding(.horizontal, AppTheme.Spacing.xl)
            .sheet(isPresented: $showForgotSheet) {
                ForgotPasswordSheet()
            }
        }
    }
}

/// Request a password-reset link by email. The emailed link opens the web reset
/// page; no account enumeration (always shows success).
private struct ForgotPasswordSheet: View {
    @Environment(\.dismiss) private var dismiss
    @State private var email = ""
    @State private var isLoading = false
    @State private var sent = false

    var body: some View {
        NavigationStack {
            VStack(spacing: AppTheme.Spacing.lg) {
                if sent {
                    Image(systemName: "envelope.badge")
                        .font(.largeTitle)
                        .foregroundStyle(.green)
                        .symbolEffect(.bounce, value: sent)
                    Text("Check your email")
                        .font(.headline)
                    Text("If an account exists for this address, you'll receive a link to reset your password. The link expires in 1 hour.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                    Button("Close") { dismiss() }
                        .padding(.top)
                } else {
                    Text("Enter your email and we'll send you a link to set a new password.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)

                    TextField("Email", text: $email)
                        .textContentType(.emailAddress)
                        .keyboardType(.emailAddress)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                        .padding()
                        .background(.quaternary)
                        .clipShape(RoundedRectangle(cornerRadius: AppTheme.CornerRadius.md))
                        .accessibilityLabel("Email address")

                    Button {
                        Task { await send() }
                    } label: {
                        Group {
                            if isLoading { ProgressView().tint(.white) } else { Text("Send link") }
                        }
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(email.contains("@") ? Color.accentColor : Color.gray)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: AppTheme.CornerRadius.md))
                    }
                    .disabled(!email.contains("@") || isLoading)
                }
                Spacer()
            }
            .padding(AppTheme.Spacing.xl)
            .navigationTitle("Reset password")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
    }

    private func send() async {
        isLoading = true
        defer { isLoading = false }
        // Always show success regardless of outcome (no enumeration).
        try? await AuthManager.shared.requestPasswordReset(email: email)
        sent = true
    }
}

#Preview {
    LoginView()
}
