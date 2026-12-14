let
    Source = Excel.CurrentWorkbook(){[Name="tblRawAdmissions"]}[Content],
    TrimmedText = Table.TransformColumns(Source, {
        {"Department", each Text.Trim(Text.Clean(_)), type text},
        {"Admission_ID", each Text.Trim(Text.Clean(_)), type text},
        {"Bed_ID", each Text.Trim(Text.Clean(_)), type text}
    }),
    RemovedDuplicates = Table.Distinct(TrimmedText, {"Admission_ID"}),
    StandardizedDept = Table.TransformColumns(RemovedDuplicates, {
        {"Department", each
            let lower = Text.Lower(Text.Combine(List.Select(Text.Split(_, " "), each _ <> ""), " "))
            in if lower = "ortho" or lower = "orthopedics" then "Orthopedics"
               else if lower = "icu & emergency" or lower = "emergency & icu" then "Emergency & ICU"
               else Text.Proper(lower), type text}
    }),
    ParsedDates = Table.TransformColumns(StandardizedDept, {
        {"Admission_Date", each Date.FromText(Text.From(_)), type date},
        {"Discharge_Date", each if _ = null or Text.Trim(Text.From(_)) = "" then null else Date.FromText(Text.From(_)), type nullable date}
    }),
    FilteredValidDates = Table.SelectRows(ParsedDates, each [Discharge_Date] = null or [Discharge_Date] >= [Admission_Date]),
    AddedStatus = Table.AddColumn(FilteredValidDates, "Patient_Status", each if [Discharge_Date] = null then "Admitted" else "Discharged", type text),
    AddedLOS = Table.AddColumn(AddedStatus, "Length_of_Stay", each if [Discharge_Date] = null then null else Duration.Days([Discharge_Date] - [Admission_Date]), Int64.Type),
    AddedMonth = Table.AddColumn(AddedLOS, "Admission_Month", each Date.ToText([Admission_Date], "yyyy-MM"), type text)
in
    AddedMonth
