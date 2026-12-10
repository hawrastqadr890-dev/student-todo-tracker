using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();
app.UseCors();

string filePath = "tasks.json";

List<TaskItem> tasks = File.Exists(filePath)
    ? JsonSerializer.Deserialize<List<TaskItem>>(File.ReadAllText(filePath)) ?? new()
    : new();

int nextId = tasks.Count > 0 ? tasks.Max(t => t.Id) + 1 : 1;

void SaveToFile()
{
    var json = JsonSerializer.Serialize(tasks, new JsonSerializerOptions { WriteIndented = true });
    File.WriteAllText(filePath, json);
}

// ١. هێنانی هەموو ئەرکەکان
app.MapGet("/tasks", () => tasks);

// ٢. زیادکردنی ئەرکی نوێ
app.MapPost("/tasks", (TaskItem newTask) =>
{
    if (string.IsNullOrWhiteSpace(newTask.Title))
        return Results.BadRequest("ناوی ئەرک نابێت بەتاڵ بێت");

    var task = newTask with
    {
        Id = nextId++,
        Priority = string.IsNullOrWhiteSpace(newTask.Priority) ? "medium" : newTask.Priority
    };

    tasks.Add(task);
    SaveToFile();
    return Results.Ok(task);
});

// ٣. دەستکاریکردنی زانیارییەکانی ئەرک (نوێ - Edit)
app.MapPut("/tasks/{id:int}", (int id, TaskItem updatedTask) =>
{
    if (string.IsNullOrWhiteSpace(updatedTask.Title))
        return Results.BadRequest("ناوی ئەرک نابێت بەتاڵ بێت");

    int index = tasks.FindIndex(t => t.Id == id);
    if (index == -1) return Results.NotFound();

    tasks[index] = tasks[index] with
    {
        Title = updatedTask.Title,
        Subject = updatedTask.Subject,
        DueDate = updatedTask.DueDate,
        Priority = string.IsNullOrWhiteSpace(updatedTask.Priority) ? "medium" : updatedTask.Priority
    };

    SaveToFile();
    return Results.Ok(tasks[index]);
});

// ٤. گۆڕینی دۆخی تەواوبوون
app.MapPut("/tasks/{id:int}/toggle", (int id) =>
{
    int index = tasks.FindIndex(t => t.Id == id);
    if (index == -1) return Results.NotFound();

    tasks[index] = tasks[index] with { IsDone = !tasks[index].IsDone };
    SaveToFile();
    return Results.Ok(tasks[index]);
});

// ٥. سڕینەوەی هەموو تەواوبووەکان
app.MapDelete("/tasks/completed", () =>
{
    tasks.RemoveAll(t => t.IsDone);
    SaveToFile();
    return Results.Ok();
});

// ٦. سڕینەوەی یەک ئەرک
app.MapDelete("/tasks/{id:int}", (int id) =>
{
    var task = tasks.FirstOrDefault(t => t.Id == id);
    if (task is null) return Results.NotFound();

    tasks.Remove(task);
    SaveToFile();
    return Results.Ok();
});

app.Run();

record TaskItem(int Id, string Title, string Subject, string DueDate, string Priority, bool IsDone);