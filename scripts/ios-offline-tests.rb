require "xcodeproj"
require "fileutils"

project_path, test_source = ARGV
project = Xcodeproj::Project.open(project_path)
app = project.targets.find { |target| target.name == "App" }
destination = File.join(File.dirname(project_path), "OfflineTests.swift")
FileUtils.cp(test_source, destination)
app.add_file_references([project.main_group.new_file("OfflineTests.swift")])
project.save

delegate = File.join(File.dirname(project_path), "App", "AppDelegate.swift")
source = File.read(delegate)
startup = /^\s*return true\s*$/
raise "Could not find the AppDelegate launch hook" unless source.match?(startup)
File.write(delegate, source.sub(startup, "\n        OfflineTests.start()\n        return true"))
