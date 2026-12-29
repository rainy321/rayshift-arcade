# Development evidence

The Python course generator determines when the moving light crosses a receiver. Its output feeds every round in the browser. The booth server scores those rounds independently and drives the second display. Both tools are part of the game.

PyCharm Community Edition 2020.2.2 (PC-202.7319.64) ran its command-line formatter on the three original Python files and its command-line inspector on the project's booth package. Inspection runs used the RayShift project profile, isolated configuration and an existing Python interpreter. The profile is in `project/.idea/inspectionProfiles/RayShift.xml`. The inspection count summaries are in `checks/ide-issues.json`. The project does not include an IDE installation, personal settings, interpreter paths or cached files.

- Initial inspections identified an absent interpreter in the temporary project. We attached Python and its standard-library type definitions in that project alone.
- A type inspection also highlighted code that returned either file contents or decoded standings. The HTTP reader now returns bytes, and a separate function validates and returns the scoreboard dictionary. A dedicated local package and typed handler property resolved import and server-interface ambiguity.
- The final inspection analyzed five Python files. Its remaining two naming notices apply to Python's required HTTP handler names, do_GET and do_POST. Six spell-check notices cover test identifiers, the project name and a header value. Previous formatter runs logged an IDE disposal exception on exit after confirming the files were formatted. The final inspection completed and the runtime tests were run separately.

To repeat the project inspection, select the local Python interpreter in PyCharm, then use the included profile on the booth folder. Version and platform differences can change advisory counts. See [the command-line inspection instructions](https://www.jetbrains.com/help/pycharm/command-line-code-inspector.html) and [formatting instructions](https://www.jetbrains.com/help/pycharm/command-line-formatter.html).

The canvas renderer and input loop are JavaScript. PyCharm's Python checks cannot provide gameplay or rendering proof. The included tests therefore run 10,000 deterministic simulations, independent score comparison, rendering checks, an in-memory control harness and the loopback service. The recorded demonstration uses the game's renderer and disclosed, predefined tap times. Its right column visualizes the replay and does not purport to show live participants.
