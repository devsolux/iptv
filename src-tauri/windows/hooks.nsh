; What SoluxHub needs from the installer (docs/RELEASING.md).

; NSIS skips a file it cannot write when it runs silently and still ends with exit code 0. Without
; the choice to skip, it cancels and ends with an error.
AllowSkipFiles off

!macro NSIS_HOOK_POSTINSTALL
  ; SoluxHub finds the installed app only through this key, so it is written last.
  ClearErrors
  WriteRegStr HKCU "Software\SoluxHub\Apps\${BUNDLEID}" "Program" "$INSTDIR\${MAINBINARYNAME}.exe"
  WriteRegStr HKCU "Software\SoluxHub\Apps\${BUNDLEID}" "Version" "${VERSION}"
  ${If} ${Errors}
    Abort
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegKey HKCU "Software\SoluxHub\Apps\${BUNDLEID}"
!macroend
