require "xcodeproj"
require "fileutils"

project_path, test_source = ARGV
project = Xcodeproj::Project.open(project_path)
app = project.targets.find { |target| target.name == "App" }
deployment = app.build_configurations.first.build_settings.fetch("IPHONEOS_DEPLOYMENT_TARGET", "14.0")
test = project.new_target(:unit_test_bundle, "OfflineTests", :ios, deployment)
test.add_dependency(app)

destination = File.join(File.dirname(project_path), "OfflineTests.swift")
FileUtils.cp(test_source, destination)
test.add_file_references([project.main_group.new_file("OfflineTests.swift")])
test.build_configurations.each do |configuration|
  settings = configuration.build_settings
  settings["PRODUCT_NAME"] = "OfflineTests"
  settings["EXECUTABLE_NAME"] = "OfflineTests"
  settings["PRODUCT_BUNDLE_IDENTIFIER"] = "af.emi.payroll.OfflineTests"
  settings["GENERATE_INFOPLIST_FILE"] = "YES"
  settings["SWIFT_VERSION"] = "5.0"
  settings["TEST_HOST"] = "$(BUILT_PRODUCTS_DIR)/App.app/$(BUNDLE_EXECUTABLE_FOLDER_PATH)/App"
  settings["BUNDLE_LOADER"] = "$(TEST_HOST)"
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(test)
scheme.set_launch_target(app)
scheme.save_as(project_path, "OfflineTests", true)
