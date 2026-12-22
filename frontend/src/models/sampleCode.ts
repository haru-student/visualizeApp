export const sampleCode = `using System;

class Program
{
    public static void Main()
    {
        int[,] matrix = { { 1, 2 }, { 3, -3 }, { -4, 1 } };
        PrintRowSums(matrix);
    }

    static void PrintRowSums(int[,] matrix)
    {
        int rows = matrix.GetLength(0);
        for (int row = 0; row < rows; row++)
        {
            int sum = SumRow(matrix, row);
            string sign = Classify(sum);
            Console.WriteLine($"{sum}: {sign}");
        }
    }

    static int SumRow(int[,] matrix, int row)
    {
        int columns = matrix.GetLength(1);
        int sum = 0;
        for (int column = 0; column < columns; column++)
            sum += matrix[row, column];
        return sum;
    }

    static string Classify(int sum)
    {
        if (sum > 0)
            return "Positive";
        else if (sum < 0)
            return "Negative";
        else
            return "Zero";
    }
}
`
