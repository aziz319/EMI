import UIKit
import WebKit

final class OfflineTests {
    static func start() {
        Task { @MainActor in
            let test = OfflineTests()
            let result: String
            do {
                try await test.checkOfflineApp()
                result = "PASS: offline launch, sign-in, dashboard chart, reports and CSV export"
            } catch {
                result = "FAIL: " + error.localizedDescription
            }
            let appHome = URL(fileURLWithPath: NSHomeDirectory())
            try? result.write(to: appHome.appendingPathComponent("emi-offline-result.txt"), atomically: true, encoding: .utf8)
        }
    }

    private func requireValue<T>(_ value: T?, _ message: String) throws -> T {
        guard let value else {
            throw NSError(domain: "OfflineTests", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
        }
        return value
    }

    @MainActor
    private func findWebView(_ view: UIView) -> WKWebView? {
        if let web = view as? WKWebView { return web }
        return view.subviews.lazy.compactMap { self.findWebView($0) }.first
    }

    @MainActor
    private func waitFor(_ name: String, condition: () async throws -> Bool) async throws {
        for _ in 0..<60 {
            if try await condition() { return }
            try await Task.sleep(nanoseconds: 250_000_000)
        }
        throw NSError(domain: "OfflineTests", code: 1, userInfo: [NSLocalizedDescriptionKey: name])
    }

    @MainActor
    func checkOfflineApp() async throws {
        var appWebView: WKWebView?
        try await waitFor("App did not present its native web view") {
            let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap { $0.windows }
            appWebView = (windows.isEmpty ? UIApplication.shared.windows : windows)
                .lazy.compactMap { self.findWebView($0) }.first
            return appWebView != nil
        }
        let web = try requireValue(appWebView, "Native web view is missing")
        let rules = try await WKContentRuleListStore.default().compileContentRuleList(
            forIdentifier: "OfflineTests",
            encodedContentRuleList: #"[{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}}]"#
        )
        web.configuration.userContentController.add(try requireValue(rules, "WebKit did not compile the offline rule"))
        web.load(URLRequest(url: try requireValue(URL(string: "capacitor://localhost"), "Invalid app URL")))

        try await waitFor("Offline login screen did not load") {
            guard !web.isLoading else { return false }
            return (try? await web.evaluateJavaScript(
                "document.readyState === 'complete' && Boolean(document.querySelector('#login-form'));"
            ) as? Bool) == true
        }
        _ = try await web.evaluateJavaScript("document.querySelector('#login-form button[type=submit]').click(); true")
        try await waitFor("Offline dashboard chart did not render") {
            (try await web.evaluateJavaScript(
                "Boolean(window.Chart?.getChart('chart-monthly-trend')?.data.datasets.length);"
            ) as? Bool) == true
        }
        print("iOS Simulator: native launch, offline sign-in and dashboard chart passed")

        _ = try await web.evaluateJavaScript("document.querySelector('[data-nav=reports]').click(); true")
        try await waitFor("Offline report did not show rows") {
            (try await web.evaluateJavaScript("Boolean(document.querySelector('#report-tbody tr'));") as? Bool) == true
        }
        print("iOS Simulator: offline report rendered")

        let cache = try requireValue(FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first, "Native cache is missing")
        let exports = cache.appendingPathComponent("emi-exports")
        _ = try await web.evaluateJavaScript("document.querySelector('#export-excel-btn').click(); true")
        var report: URL?
        try await waitFor("CSV was not written to the native export directory") {
            report = (try? FileManager.default.contentsOfDirectory(at: exports, includingPropertiesForKeys: nil))?
                .first { $0.pathExtension == "csv" }
            return report != nil
        }
        let csv = try String(contentsOf: requireValue(report, "Native CSV is missing"), encoding: .utf8)
        guard csv.split(separator: "\n").count > 1 else {
            throw NSError(domain: "OfflineTests", code: 1, userInfo: [NSLocalizedDescriptionKey: "CSV contained no report rows"])
        }
        print("iOS Simulator: offline native CSV file verified")
    }
}
