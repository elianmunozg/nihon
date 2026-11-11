!macro customUnInstall
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/DELETEUSERDATA" $R1
  ${If} ${Errors}
    IfSilent keepNihonData
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Also remove Nihon user data (library, settings, downloads and personal packs)?$\r$\n$\r$\nChoose No to keep it. Files outside Nihon's user-data folder are kept." /SD IDNO IDNO keepNihonData
  ${EndIf}
  ReadEnvStr $R2 "NIHON_PACKAGED_TEST"
  StrCpy $R3 ""
  ${If} $R2 == "1"
    StrCpy $R3 " --nihon-packaged-test"
  ${EndIf}
  ClearErrors
  ${GetOptions} $R0 "/NIHONPACKAGEDTEST" $R1
  ${IfNot} ${Errors}
    StrCpy $R3 " --nihon-packaged-test"
  ${EndIf}
  nsExec::ExecToStack '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --nihon-remove-user-data --nihon-confirm-remove-user-data$R3'
  Pop $0
  Pop $1
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONINFORMATION "Nihon could not remove all user data. Close Nihon and remove its user-data folder manually if desired. Your files were kept where removal failed." /SD IDOK
  ${EndIf}
  keepNihonData:
!macroend
